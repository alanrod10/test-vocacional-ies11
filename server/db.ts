import { desc, eq, sql } from "drizzle-orm";
import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import mysql, { type Pool, type PoolOptions } from "mysql2/promise";
import bcrypt from "bcryptjs";
import { AdminUser, adminUsers, InsertAdminUser, InsertUser, vocationalAdminActions, vocationalAssessments, VocationalAssessment, users } from "../drizzle/schema.js";
import {
  CANDIDATE_V2_PROGRAM_NAMES,
  CATALOG_VERSION,
  EXPO_CATALOG_VERSION,
  getOptionLabelForQuestionnaireVersion,
  LEGACY_CATALOG_VERSION,
  LEGACY_NAME_ALIASES,
  LEGACY_PROGRAM_NAMES,
  LEGACY_PROGRAMS,
  normalizeSelections,
  normalizeSelectionsV2,
  normalizeLegacySelections,
  legacySelectionsToIndices,
  PROGRAM_BY_ID,
  PROGRAM_BY_NAME,
  PROGRAM_CATALOG,
  PROGRAM_NAMES,
  PROGRAMS,
  QUESTIONS,
  QUESTIONS_V2,
  LEGACY_QUESTIONS,
  RETIRED_PROGRAM,
  selectionsToIndices,
} from "../shared/vocational.js";
import { applyPrivacySuppression, DistributionItem } from "./privacySuppression.js";
import { ENV } from "./_core/env.js";

let _pool: Pool | null = null;
let _db: MySql2Database<Record<string, never>> | null = null;

function isLocalDatabaseHost(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase();
  return (
    normalized === "localhost" ||
    normalized === "127.0.0.1" ||
    normalized === "::1" ||
    normalized === "[::1]"
  );
}

function buildMysqlPoolOptions(databaseUrl: string): PoolOptions {
  const parsed = new URL(databaseUrl);
  const hostname = parsed.hostname || "localhost";
  const port = parsed.port ? Number(parsed.port) : 3306;
  const user = parsed.username ? decodeURIComponent(parsed.username) : undefined;
  const password = parsed.password ? decodeURIComponent(parsed.password) : undefined;
  const database = parsed.pathname ? decodeURIComponent(parsed.pathname.replace(/^\/+/, "")) : undefined;

  const baseOptions: PoolOptions = {
    host: hostname,
    port,
    user,
    password,
    database,
    waitForConnections: true,
    connectionLimit: 5,
    maxIdle: 2,
    idleTimeout: 60_000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10_000,
  };

  if (!isLocalDatabaseHost(hostname)) {
    let rejectUnauthorized = true;
    const sslParam = parsed.searchParams.get("ssl");
    if (sslParam) {
      try {
        const parsedSsl = JSON.parse(sslParam) as { rejectUnauthorized?: boolean };
        if (typeof parsedSsl?.rejectUnauthorized === "boolean") {
          rejectUnauthorized = parsedSsl.rejectUnauthorized;
        }
      } catch {
        // Si no es JSON (ej. ssl=true), mantenemos verificación estricta TLSv1.2+
      }
    }
    baseOptions.ssl = {
      minVersion: "TLSv1.2",
      rejectUnauthorized,
    };
  }

  return baseOptions;
}

// Lazily create the drizzle instance so local tooling and hermetic unit tests can run without a live DB.
export async function getDb() {
  if (process.env.NODE_ENV === "test" && !process.env.ALLOW_TEST_DB) {
    return null;
  }
  if (!_db && process.env.DATABASE_URL) {
    try {
      const poolOptions = buildMysqlPoolOptions(process.env.DATABASE_URL);
      _pool = mysql.createPool(poolOptions);
      _db = drizzle(_pool);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _pool = null;
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export type CreateAssessmentInput = {
  firstName?: string | null;
  lastName?: string | null;
  age?: number | null;
  ageGroup?: string | null;
  sex: string;
  studyIntent: string;
  locality: string;
  educationStatus: string;
  dataConsent: boolean;
  resultProgram: string;
  resultArea: string;
  selections: Record<string, string> | number[];
  scoreSnapshot: { id?: string; program: string; score: number; area: string }[];
  questionnaireVersion: string;
  catalogVersion: string;
  engineVersion?: string;
};

export async function createVocationalAssessment(input: CreateAssessmentInput) {
  const db = await getDb();
  if (!db) throw new Error("La base de datos no está disponible.");
  const result = await db.insert(vocationalAssessments).values(input);
  return Number(result[0].insertId);
}

export async function listVocationalAssessments() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(vocationalAssessments).orderBy(desc(vocationalAssessments.createdAt));
}

export type AggregatedCatalogView = {
  version: string;
  label: string;
  programCount: number;
  isConsolidated?: boolean;
  total: number;
  averageAge: number;
  tieCount: number;
  tieRate: number;
  topProgram: { program: string; count: number; area: string } | null;
  ranking: { program: string; area: string; count: number }[];
  topThreeRanking: { program: string; area: string; first: number; second: number; third: number; count: number }[];
  areaDistribution: DistributionItem[];
  sexDistribution: DistributionItem[];
  ageDistribution: DistributionItem[];
  localityDistribution: DistributionItem[];
  educationDistribution: DistributionItem[];
  studyIntentDistribution: DistributionItem[];
};

export type AggregatedAnalyticsResult = AggregatedCatalogView & {
  totalAll: number;
  catalogViews: AggregatedCatalogView[];
  unknownCatalogTotal: number;
  unknownCatalogVersions: string[];
};

function buildEmptyCatalogView(
  version: string,
  label: string,
  programNames: string[],
  programs: Record<string, { area: string }>,
  isConsolidated = false
): AggregatedCatalogView {
  return {
    version,
    label,
    programCount: programNames.length,
    isConsolidated,
    total: 0,
    averageAge: 0,
    tieCount: 0,
    tieRate: 0,
    topProgram: null,
    ranking: programNames.map((program) => ({
      program,
      area: programs[program]?.area ?? "Otras",
      count: 0,
    })),
    topThreeRanking: programNames.map((program) => ({
      program,
      area: programs[program]?.area ?? "Otras",
      first: 0,
      second: 0,
      third: 0,
      count: 0,
    })),
    areaDistribution: [],
    sexDistribution: [],
    ageDistribution: [],
    localityDistribution: [],
    educationDistribution: [],
    studyIntentDistribution: [],
  };
}

/**
 * Consulta y agrupa las estadísticas analíticas directamente en el motor de base de datos SQL (Drizzle).
 * No carga registros individuales ni datos PII en memoria RAM.
 * Aplica supresión estricta de grupos menores a 3 con supresión complementaria (S6).
 */
export async function getAggregatedAnalytics(_catalogVersionFilter?: string): Promise<AggregatedAnalyticsResult> {
  const emptyViews: AggregatedCatalogView[] = [
    buildEmptyCatalogView(CATALOG_VERSION, "Catálogo Único Oficial (18 Tecnicaturas Superiores)", PROGRAM_NAMES, PROGRAMS),
  ];

  const db = await getDb();
  if (!db) {
    const active = emptyViews[0];
    return {
      ...active,
      totalAll: 0,
      catalogViews: emptyViews,
      unknownCatalogTotal: 0,
      unknownCatalogVersions: [],
    };
  }

  try {
    // 1. Totales y KPIs agrupados por versión de catálogo (conteo exacto de edades válidas para evitar sesgo por nulos)
    const summaryRows = await db
      .select({
        catalogVersion: vocationalAssessments.catalogVersion,
        total: sql<number>`count(*)`,
        ageCount: sql<number>`count(case when ${vocationalAssessments.age} is not null and ${vocationalAssessments.age} > 0 then 1 else null end)`,
        ageSum: sql<number>`coalesce(sum(case when ${vocationalAssessments.age} is not null and ${vocationalAssessments.age} > 0 then ${vocationalAssessments.age} else 0 end), 0)`,
        tieCount: sql<number>`coalesce(sum(case when json_extract(${vocationalAssessments.scoreSnapshot}, '$[0].score') = json_extract(${vocationalAssessments.scoreSnapshot}, '$[1].score') then 1 else 0 end), 0)`,
      })
      .from(vocationalAssessments)
      .groupBy(vocationalAssessments.catalogVersion);

    // 2. Ranking de programas (Top 1)
    const programRows = await db
      .select({
        catalogVersion: vocationalAssessments.catalogVersion,
        program: vocationalAssessments.resultProgram,
        area: vocationalAssessments.resultArea,
        count: sql<number>`count(*)`,
      })
      .from(vocationalAssessments)
      .groupBy(vocationalAssessments.catalogVersion, vocationalAssessments.resultProgram, vocationalAssessments.resultArea);

    // 3. Top 3 colocaciones
    const firstRows = await db
      .select({
        catalogVersion: vocationalAssessments.catalogVersion,
        program: sql<string>`coalesce(json_unquote(json_extract(${vocationalAssessments.scoreSnapshot}, '$[0].program')), ${vocationalAssessments.resultProgram})`,
        count: sql<number>`count(*)`,
      })
      .from(vocationalAssessments)
      .groupBy(vocationalAssessments.catalogVersion, sql`coalesce(json_unquote(json_extract(${vocationalAssessments.scoreSnapshot}, '$[0].program')), ${vocationalAssessments.resultProgram})`);

    const secondRows = await db
      .select({
        catalogVersion: vocationalAssessments.catalogVersion,
        program: sql<string>`json_unquote(json_extract(${vocationalAssessments.scoreSnapshot}, '$[1].program'))`,
        count: sql<number>`count(*)`,
      })
      .from(vocationalAssessments)
      .where(sql`json_extract(${vocationalAssessments.scoreSnapshot}, '$[1].program') is not null`)
      .groupBy(vocationalAssessments.catalogVersion, sql`json_unquote(json_extract(${vocationalAssessments.scoreSnapshot}, '$[1].program'))`);

    const thirdRows = await db
      .select({
        catalogVersion: vocationalAssessments.catalogVersion,
        program: sql<string>`json_unquote(json_extract(${vocationalAssessments.scoreSnapshot}, '$[2].program'))`,
        count: sql<number>`count(*)`,
      })
      .from(vocationalAssessments)
      .where(sql`json_extract(${vocationalAssessments.scoreSnapshot}, '$[2].program') is not null`)
      .groupBy(vocationalAssessments.catalogVersion, sql`json_unquote(json_extract(${vocationalAssessments.scoreSnapshot}, '$[2].program'))`);

    // 4. Áreas
    const areaRows = await db
      .select({
        catalogVersion: vocationalAssessments.catalogVersion,
        area: vocationalAssessments.resultArea,
        count: sql<number>`count(*)`,
      })
      .from(vocationalAssessments)
      .groupBy(vocationalAssessments.catalogVersion, vocationalAssessments.resultArea);

    // 5. Demografía: Sexo
    const sexRows = await db
      .select({
        catalogVersion: vocationalAssessments.catalogVersion,
        sex: vocationalAssessments.sex,
        count: sql<number>`count(*)`,
      })
      .from(vocationalAssessments)
      .groupBy(vocationalAssessments.catalogVersion, vocationalAssessments.sex);

    // 6. Demografía: Grupos de Edad
    const ageGroupExpr = sql<string>`case
      when ${vocationalAssessments.age} is not null and ${vocationalAssessments.age} > 0 then
        case
          when ${vocationalAssessments.age} < 18 then '<18'
          when ${vocationalAssessments.age} <= 24 then '18–24'
          when ${vocationalAssessments.age} <= 34 then '25–34'
          else '35+'
        end
      when ${vocationalAssessments.ageGroup} in ('13-15', '16-18') then '<18'
      when ${vocationalAssessments.ageGroup} = '19-25' then '18–24'
      when ${vocationalAssessments.ageGroup} = '26+' then '25–34'
      else 'No informado'
    end`;

    const ageRows = await db
      .select({
        catalogVersion: vocationalAssessments.catalogVersion,
        ageGroup: ageGroupExpr,
        count: sql<number>`count(*)`,
      })
      .from(vocationalAssessments)
      .groupBy(vocationalAssessments.catalogVersion, ageGroupExpr);

    // 7. Demografía: Localidad
    const localityRows = await db
      .select({
        catalogVersion: vocationalAssessments.catalogVersion,
        locality: vocationalAssessments.locality,
        count: sql<number>`count(*)`,
      })
      .from(vocationalAssessments)
      .groupBy(vocationalAssessments.catalogVersion, vocationalAssessments.locality);

    // 8. Demografía: Situación Educativa
    const educationRows = await db
      .select({
        catalogVersion: vocationalAssessments.catalogVersion,
        educationStatus: vocationalAssessments.educationStatus,
        count: sql<number>`count(*)`,
      })
      .from(vocationalAssessments)
      .groupBy(vocationalAssessments.catalogVersion, vocationalAssessments.educationStatus);

    // 9. Intención de Estudio
    const studyIntentRows = await db
      .select({
        catalogVersion: vocationalAssessments.catalogVersion,
        studyIntent: vocationalAssessments.studyIntent,
        count: sql<number>`count(*)`,
      })
      .from(vocationalAssessments)
      .groupBy(vocationalAssessments.catalogVersion, vocationalAssessments.studyIntent);

    const totalAll = summaryRows.reduce((acc, row) => acc + Number(row.total || 0), 0);

    const buildCatalogView = (
      version: string,
      label: string,
      programNames: string[],
      programs: Record<string, { area: string }>,
      isConsolidated = false
    ): AggregatedCatalogView => {
      const total = totalAll;
      const tieCount = summaryRows.reduce((acc, r) => acc + Number(r.tieCount || 0), 0);
      const tieRate = total > 0 ? Number(((tieCount / total) * 100).toFixed(1)) : 0;

      const totalWithAge = summaryRows.reduce((acc, r) => acc + Number(r.ageCount || 0), 0);
      const sumAge = summaryRows.reduce((acc, r) => acc + Number(r.ageSum || 0), 0);
      const averageAge = totalWithAge > 0 ? Number((sumAge / totalWithAge).toFixed(1)) : 0;

      const progCounts: Record<string, number> = {};
      programRows.forEach((r) => {
        const prog = PROGRAMS[r.program] ? r.program : (LEGACY_NAME_ALIASES[r.program] ?? r.program);
        progCounts[prog] = (progCounts[prog] || 0) + Number(r.count || 0);
      });

      const ranking = programNames
        .map((program) => ({
          program,
          area: programs[program]?.area ?? "Otras",
          count: progCounts[program] ?? 0,
        }))
        .sort((a, b) => b.count - a.count || a.program.localeCompare(b.program));

      const firstCounts: Record<string, number> = {};
      firstRows.forEach((r) => {
        const prog = PROGRAMS[r.program] ? r.program : (LEGACY_NAME_ALIASES[r.program] ?? r.program);
        firstCounts[prog] = (firstCounts[prog] || 0) + Number(r.count || 0);
      });
      const secondCounts: Record<string, number> = {};
      secondRows.forEach((r) => {
        const prog = PROGRAMS[r.program] ? r.program : (LEGACY_NAME_ALIASES[r.program] ?? r.program);
        secondCounts[prog] = (secondCounts[prog] || 0) + Number(r.count || 0);
      });
      const thirdCounts: Record<string, number> = {};
      thirdRows.forEach((r) => {
        const prog = PROGRAMS[r.program] ? r.program : (LEGACY_NAME_ALIASES[r.program] ?? r.program);
        thirdCounts[prog] = (thirdCounts[prog] || 0) + Number(r.count || 0);
      });

      const topThreeRanking = programNames
        .map((program) => {
          const first = firstCounts[program] || 0;
          const second = secondCounts[program] || 0;
          const third = thirdCounts[program] || 0;
          return {
            program,
            area: programs[program]?.area ?? "Otras",
            first,
            second,
            third,
            count: first + second + third,
          };
        })
        .sort((a, b) => b.count - a.count || b.first - a.first || a.program.localeCompare(b.program));

      const areaCounts: Record<string, number> = {};
      areaRows.forEach((r) => {
        areaCounts[r.area] = (areaCounts[r.area] || 0) + Number(r.count || 0);
      });
      const areaDistribution = Object.entries(areaCounts).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);

      // Demográficos con Supresión Estricta N < 3 y Complementaria
      const sexCounts: Record<string, number> = {};
      sexRows.forEach((r) => { sexCounts[r.sex] = (sexCounts[r.sex] || 0) + Number(r.count || 0); });
      const sexDistribution = applyPrivacySuppression(Object.entries(sexCounts).map(([label, value]) => ({ label, value })));

      const ageCounts: Record<string, number> = {};
      ageRows.forEach((r) => { ageCounts[r.ageGroup] = (ageCounts[r.ageGroup] || 0) + Number(r.count || 0); });
      const ageDistribution = applyPrivacySuppression(Object.entries(ageCounts).map(([label, value]) => ({ label, value })));

      const localityCounts: Record<string, number> = {};
      localityRows.forEach((r) => { localityCounts[r.locality] = (localityCounts[r.locality] || 0) + Number(r.count || 0); });
      const localityDistribution = applyPrivacySuppression(Object.entries(localityCounts).map(([label, value]) => ({ label, value })));

      const educationCounts: Record<string, number> = {};
      educationRows.forEach((r) => { educationCounts[r.educationStatus] = (educationCounts[r.educationStatus] || 0) + Number(r.count || 0); });
      const educationDistribution = applyPrivacySuppression(Object.entries(educationCounts).map(([label, value]) => ({ label, value })));

      const studyIntentCounts: Record<string, number> = {};
      studyIntentRows.forEach((r) => { studyIntentCounts[r.studyIntent] = (studyIntentCounts[r.studyIntent] || 0) + Number(r.count || 0); });
      const studyIntentDistribution = applyPrivacySuppression(Object.entries(studyIntentCounts).map(([label, value]) => ({ label, value })));

      return {
        version,
        label,
        programCount: programNames.length,
        isConsolidated,
        total,
        averageAge,
        tieCount,
        tieRate,
        topProgram: ranking[0] ?? null,
        ranking,
        topThreeRanking,
        areaDistribution,
        sexDistribution,
        ageDistribution,
        localityDistribution,
        educationDistribution,
        studyIntentDistribution,
      };
    };

    const catalogViews: AggregatedCatalogView[] = [
      buildCatalogView(CATALOG_VERSION, "Catálogo Único Oficial (18 Tecnicaturas Superiores)", PROGRAM_NAMES, PROGRAMS),
    ];

    const active = catalogViews[0];

    return {
      ...active,
      totalAll,
      catalogViews,
      unknownCatalogTotal: 0,
      unknownCatalogVersions: [],
    };
  } catch (error) {
    console.warn("[Database] Cannot execute aggregated analytics query (database unavailable or disconnected):", error);
    const active = emptyViews[0];
    return {
      ...active,
      totalAll: 0,
      catalogViews: emptyViews,
      unknownCatalogTotal: 0,
      unknownCatalogVersions: [],
    };
  }
}

export function escapeCsv(value: unknown) {
  const text = value === null || value === undefined ? "" : String(value);
  // Evita que Excel interprete información aportada por una persona como una fórmula (S7).
  const safeText = /^[=+\-@]/.test(text.trimStart()) ? `'${text}` : text;
  return `"${safeText.replace(/"/g, '""')}"`;
}

// Excel en configuraciones regionales en español abre el archivo directamente en
// columnas cuando el delimitador es punto y coma. Las comillas preservan valores
// que contengan comas, punto y coma o saltos de línea.
export const CSV_DELIMITER = ";";

function formatUtcDate(value: Date | string) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? String(value ?? "") : date.toISOString();
}

function formatJujuyDate(value: Date | string) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const values = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Jujuy",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date).reduce<Record<string, string>>((parts, part) => {
    parts[part.type] = part.value;
    return parts;
  }, {});

  return `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}:${values.second}-03:00`;
}

export type DimensionalTableType = "evaluations" | "affinities" | "responses";

export const FACT_EVALUACIONES_HEADERS = [
  "ID_Evaluacion",
  "Fecha_UTC",
  "Fecha_Argentina_Jujuy",
  "Version_Cuestionario",
  "Version_Catalogo",
  "Version_Motor",
  "Edad",
  "Grupo_Edad",
  "Sexo",
  "Localidad",
  "Situacion_Educativa",
  "Intencion_Estudiar_IES11",
  "Consentimiento_Datos",
  "Tecnicatura_Recomendada",
  "Area_Recomendada",
];

export const FACT_AFINIDADES_HEADERS = [
  "ID_Evaluacion",
  "Posicion_Top",
  "Program_ID",
  "Carrera",
  "Puntaje_Afinidad",
  "Area",
  "Es_Afinidad_Ganadora",
  "Es_Empate_Top",
];

export const FACT_RESPUESTAS_HEADERS = [
  "ID_Evaluacion",
  "Numero_Pregunta",
  "Question_ID",
  "Pregunta_Texto",
  "Indice_Opcion",
  "Option_ID",
  "Texto_Opcion",
];

export function formatFactEvaluacionesRows(rows: VocationalAssessment[]): string {
  return rows
    .map((row) =>
      [
        row.id,
        formatUtcDate(row.createdAt),
        formatJujuyDate(row.createdAt),
        row.questionnaireVersion ?? "2026.08-original",
        row.catalogVersion ?? "2026.08-legado-19",
        row.engineVersion ?? "2026.10-ids-estables",
        row.age ?? "",
        row.ageGroup ?? "",
        row.sex ?? "",
        row.locality ?? "",
        row.educationStatus ?? "",
        row.studyIntent ?? "",
        row.dataConsent ? "Sí" : "No",
        row.resultProgram ?? "",
        row.resultArea ?? "",
      ]
        .map(escapeCsv)
        .join(CSV_DELIMITER)
    )
    .join("\n");
}

export function buildFactEvaluacionesCsv(rows: VocationalAssessment[]): string {
  const header = FACT_EVALUACIONES_HEADERS.map(escapeCsv).join(CSV_DELIMITER);
  const data = formatFactEvaluacionesRows(rows);
  return data.length > 0 ? `\uFEFF${header}\n${data}` : `\uFEFF${header}`;
}

export function formatFactAfinidadesRows(rows: VocationalAssessment[]): string {
  const lines: string[] = [];
  for (const row of rows) {
    const scoreSnapshot = Array.isArray(row.scoreSnapshot) ? row.scoreSnapshot : [];
    const isTopTie = scoreSnapshot.length > 1 && scoreSnapshot[0].score === scoreSnapshot[1].score;
    const topScore = scoreSnapshot.length > 0 ? scoreSnapshot[0].score : null;

    scoreSnapshot.forEach((affinity, index) => {
      const programId =
        (affinity as any).id ??
        PROGRAM_BY_NAME[affinity.program]?.id ??
        PROGRAM_BY_ID[affinity.program]?.id ??
        affinity.program;
      const area = affinity.area || PROGRAM_BY_NAME[affinity.program]?.area || "";
      const isWinner = index === 0 ? "Sí" : "No";
      const isTopTieRow = isTopTie && affinity.score === topScore ? "Sí" : "No";

      lines.push(
        [
          row.id,
          index + 1,
          programId,
          affinity.program,
          affinity.score,
          area,
          isWinner,
          isTopTieRow,
        ]
          .map(escapeCsv)
          .join(CSV_DELIMITER)
      );
    });
  }
  return lines.join("\n");
}

export function buildFactAfinidadesCsv(rows: VocationalAssessment[]): string {
  const header = FACT_AFINIDADES_HEADERS.map(escapeCsv).join(CSV_DELIMITER);
  const data = formatFactAfinidadesRows(rows);
  return data.length > 0 ? `\uFEFF${header}\n${data}` : `\uFEFF${header}`;
}

export function formatFactRespuestasRows(rows: VocationalAssessment[]): string {
  const lines: string[] = [];
  for (const row of rows) {
    const isV2 =
      row.catalogVersion?.includes("36") ||
      row.questionnaireVersion?.includes("36") ||
      row.engineVersion?.includes("v2") ||
      (Array.isArray(row.selections) && row.selections.length === 36) ||
      (typeof row.selections === "object" &&
        row.selections !== null &&
        !Array.isArray(row.selections) &&
        Object.keys(row.selections).some((k) => k.startsWith("q_r") || k.startsWith("q_i")));

    const questionsList = isV2 ? QUESTIONS : LEGACY_QUESTIONS;
    const normalized = isV2 ? normalizeSelections(row.selections) : normalizeLegacySelections(row.selections);
    const indices = isV2
      ? (Array.isArray(row.selections)
          ? row.selections
          : QUESTIONS.map((q) => {
              const optId = (row.selections as Record<string, string>)[q.id];
              return q.options.findIndex((opt) => opt.id === optId);
            }))
      : (Array.isArray(row.selections)
          ? row.selections
          : legacySelectionsToIndices(row.selections));

    questionsList.forEach((question, qIndex) => {
      const selectedOptionId = normalized[question.id];
      const optionIndex = indices[qIndex];
      const isValidSelection = Number.isInteger(optionIndex) && optionIndex >= 0;

      const optId = isValidSelection ? (question.options[optionIndex]?.id ?? selectedOptionId ?? "") : "";
      const optLabel = isValidSelection
        ? (isV2
            ? question.options[optionIndex]?.label ?? ""
            : getOptionLabelForQuestionnaireVersion(row.questionnaireVersion, qIndex, optionIndex))
        : "";

      lines.push(
        [
          row.id,
          question.numericId,
          question.id,
          question.prompt,
          isValidSelection ? optionIndex + 1 : "",
          optId,
          optLabel,
        ]
          .map(escapeCsv)
          .join(CSV_DELIMITER)
      );
    });
  }
  return lines.join("\n");
}

export function buildFactRespuestasCsv(rows: VocationalAssessment[]): string {
  const header = FACT_RESPUESTAS_HEADERS.map(escapeCsv).join(CSV_DELIMITER);
  const data = formatFactRespuestasRows(rows);
  return data.length > 0 ? `\uFEFF${header}\n${data}` : `\uFEFF${header}`;
}

/** Exportación dimensional completa (alias a FactEvaluaciones para compatibilidad retroactiva). */
export const buildVocationalCsv = buildFactEvaluacionesCsv;

/**
 * Exportación dimensional en formato largo para Power BI y análisis reproducible (S7).
 * Utiliza procesamiento por lotes para evitar sobrecarga en memoria RAM.
 */
export async function exportDimensionalCsv(
  table: DimensionalTableType = "evaluations",
  rows?: VocationalAssessment[],
  batchSize = 500
): Promise<{ content: string; filename: string; recordCount: number }> {
  const today = new Date().toISOString().slice(0, 10);
  let filename = `FactEvaluaciones-${today}.csv`;
  if (table === "affinities") {
    filename = `FactAfinidades-${today}.csv`;
  } else if (table === "responses") {
    filename = `FactRespuestas-${today}.csv`;
  }

  // Si se proporcionan filas pre-cargadas (ej. desde el router o pruebas unitarias con mocks)
  if (rows) {
    let content = "";
    if (table === "affinities") {
      content = buildFactAfinidadesCsv(rows);
    } else if (table === "responses") {
      content = buildFactRespuestasCsv(rows);
    } else {
      content = buildFactEvaluacionesCsv(rows);
    }
    return { content, filename, recordCount: rows.length };
  }

  const db = await getDb();

  // Si db está configurada, consultamos por lotes directamente para bajo consumo de memoria RAM (S7)
  if (db) {
    try {
      let offset = 0;
      let totalAssessments = 0;
      const chunks: string[] = [];

      let headerRow = "";
      if (table === "affinities") {
        headerRow = FACT_AFINIDADES_HEADERS.map(escapeCsv).join(CSV_DELIMITER);
      } else if (table === "responses") {
        headerRow = FACT_RESPUESTAS_HEADERS.map(escapeCsv).join(CSV_DELIMITER);
      } else {
        headerRow = FACT_EVALUACIONES_HEADERS.map(escapeCsv).join(CSV_DELIMITER);
      }
      chunks.push(`\uFEFF${headerRow}`);

      while (true) {
        const batch = await db
          .select()
          .from(vocationalAssessments)
          .orderBy(vocationalAssessments.id)
          .limit(batchSize)
          .offset(offset);

        if (batch.length === 0) break;
        totalAssessments += batch.length;

        let batchContent = "";
        if (table === "affinities") {
          batchContent = formatFactAfinidadesRows(batch);
        } else if (table === "responses") {
          batchContent = formatFactRespuestasRows(batch);
        } else {
          batchContent = formatFactEvaluacionesRows(batch);
        }

        if (batchContent.length > 0) {
          chunks.push(batchContent);
        }

        offset += batch.length;
        if (batch.length < batchSize) break;
      }

      const content = chunks.join("\n");
      return { content, filename, recordCount: totalAssessments };
    } catch {
      // Fallback a listVocationalAssessments si la consulta por lotes falla
    }
  }

  // Fallback si no hay conexión mysql directa activa:
  const fallbackRows = await listVocationalAssessments();
  let content = "";
  if (table === "affinities") {
    content = buildFactAfinidadesCsv(fallbackRows);
  } else if (table === "responses") {
    content = buildFactRespuestasCsv(fallbackRows);
  } else {
    content = buildFactEvaluacionesCsv(fallbackRows);
  }
  return { content, filename, recordCount: fallbackRows.length };
}

export async function deleteVocationalAssessment(id: number): Promise<boolean> {
  const db = await getDb();
  if (!db) throw new Error("La base de datos no está disponible.");
  const result = await db.delete(vocationalAssessments).where(eq(vocationalAssessments.id, id));
  return Number(result[0].affectedRows ?? 0) > 0;
}

export async function deleteAllVocationalAssessments() {
  const db = await getDb();
  if (!db) throw new Error("La base de datos no está disponible.");
  const result = await db.delete(vocationalAssessments);
  return Number(result[0].affectedRows ?? 0);
}

export async function recordVocationalAdminAction(
  action: string,
  outcome: "success" | "denied",
  metadata: Record<string, unknown>,
  ipAddress?: string | null,
  actor?: string
) {
  const db = await getDb();
  if (!db) return;
  await db.insert(vocationalAdminActions).values({
    action,
    outcome,
    metadata,
    ipAddress: ipAddress ?? null,
    actor: actor ?? "admin",
  });
}

export async function getAdminUserByUsername(username: string): Promise<AdminUser | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(adminUsers).where(eq(adminUsers.username, username)).limit(1);
  return result[0];
}

export async function getAdminUserById(id: number): Promise<AdminUser | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(adminUsers).where(eq(adminUsers.id, id)).limit(1);
  return result[0];
}

export async function countAdminUsers(): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const result = await db.select().from(adminUsers);
  return result.length;
}

export async function createAdminUser(user: { username: string; passwordHash: string; role?: "viewer" | "admin" }): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("La base de datos no está disponible.");
  const result = await db.insert(adminUsers).values({
    username: user.username,
    passwordHash: user.passwordHash,
    role: user.role ?? "viewer",
  });
  return Number(result[0].insertId);
}

let _adminSeedCompleted = false;
let _adminSeedInFlight: Promise<void> | null = null;

export async function ensureInitialAdminSeeded(): Promise<void> {
  if (_adminSeedCompleted || (process.env.NODE_ENV === "test" && !process.env.ALLOW_TEST_DB)) {
    return;
  }
  if (_adminSeedInFlight) {
    return _adminSeedInFlight;
  }

  _adminSeedInFlight = (async () => {
    const initialUsername = (process.env.ADMIN_INITIAL_USER || "admin").trim();
    const initialPassword = (process.env.ADMIN_INITIAL_PASSWORD || process.env.ADMIN_ACTION_PASSWORD)?.trim();

    if (!initialPassword) {
      return;
    }

    const db = await getDb();
    if (!db) return;

    try {
      const existing = await countAdminUsers();
      if (existing === 0) {
        const passwordHash = await bcrypt.hash(initialPassword, 10);
        await db
          .insert(adminUsers)
          .values({
            username: initialUsername,
            passwordHash,
            role: "admin",
          })
          .onDuplicateKeyUpdate({
            set: { username: initialUsername },
          });
        console.log(`[Seguridad] Administrador inicial sembrado: ${initialUsername}`);
      }
      _adminSeedCompleted = true;
    } catch (error) {
      // No se marca _adminSeedCompleted = true para permitir reintento limpio en la próxima petición
      console.warn("[Seguridad] No se pudo verificar o sembrar el usuario administrador inicial:", error);
    } finally {
      _adminSeedInFlight = null;
    }
  })();

  return _adminSeedInFlight;
}

export const seedInitialAdminUser = ensureInitialAdminSeeded;
