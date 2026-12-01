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
  v2SelectionsToIndices,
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

function toSafeNumber(value: unknown): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "bigint") return Number(value);
  if (typeof value === "string") {
    const parsed = Number(value.trim());
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function unwrapExecuteRows<T extends Record<string, unknown>>(result: unknown): T[] {
  if (Array.isArray(result)) {
    if (result.length > 0 && Array.isArray(result[0])) {
      return result[0] as T[];
    }
    if (result.length === 0) {
      return [];
    }
    return result as T[];
  }
  if (
    result &&
    typeof result === "object" &&
    "rows" in result &&
    Array.isArray((result as { rows: unknown }).rows)
  ) {
    return (result as { rows: T[] }).rows;
  }
  return [];
}

/**
 * Consulta y agrupa las estadísticas analíticas directamente en el motor de base de datos SQL (MySQL / TiDB Cloud).
 * Utiliza subconsultas derivadas explícitas compatibles con ONLY_FULL_GROUP_BY de TiDB Cloud.
 * No carga registros individuales ni datos PII en memoria RAM.
 * Aplica supresión estricta de grupos menores a 3 con supresión complementaria (S6) únicamente a desgloses demográficos.
 */
const LEGACY_AREA_ALIASES: Record<string, string> = {
  "Salud y Bienestar": "Salud y Atención a las Personas",
  "Tecnología e Innovación": "Informática y Tecnología",
  "Industria, Ambiente y Seguridad": "Energía, Ambiente y Seguridad",
  "Diseño y Arte Aplicado": "Diseño e Indumentaria",
  "Gastronomía, Turismo y Patrimonio": "Turismo y Servicios",
};

function normalizeAnalyticsArea(area: string): string {
  return LEGACY_AREA_ALIASES[area] ?? area;
}

export async function getAggregatedAnalytics(
  catalogVersionFilter?: string,
  options?: { throwOnError?: boolean }
): Promise<AggregatedAnalyticsResult> {
  const activeVersion = catalogVersionFilter || CATALOG_VERSION;
  const emptyViews: AggregatedCatalogView[] = [
    buildEmptyCatalogView(activeVersion, "Oferta Educativa 2027 (13 Tecnicaturas Superiores)", PROGRAM_NAMES, PROGRAMS),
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
    type SummaryRow = {
      catalog_version: string;
      total: unknown;
      age_count: unknown;
      age_sum: unknown;
      tie_count: unknown;
    };
    type ProgramRow = { catalog_version: string; program: string; area: string; cnt: unknown };
    type PlacementRow = { catalog_version: string; program: string; cnt: unknown };
    type AreaRow = { catalog_version: string; area: string; cnt: unknown };
    type SexRow = { catalog_version: string; sex: string; cnt: unknown };
    type AgeRow = { catalog_version: string; age_group: string; cnt: unknown };
    type LocalityRow = { catalog_version: string; locality: string; cnt: unknown };
    type EducationRow = { catalog_version: string; education_status: string; cnt: unknown };
    type StudyIntentRow = { catalog_version: string; study_intent: string; cnt: unknown };

    // Ola 1 (5 consultas <= connectionLimit: 5): KPIs globales, ranking Top 1 y colocaciones Top 3 con subconsultas derivadas compatibles con TiDB ONLY_FULL_GROUP_BY
    const [summaryRes, programRes, firstRes, secondRes, thirdRes] = await Promise.all([
      db.execute(sql`
        SELECT
          \`catalogVersion\` AS catalog_version,
          COUNT(*) AS total,
          COALESCE(SUM(CASE WHEN \`age\` IS NOT NULL AND \`age\` > 0 THEN 1 ELSE 0 END), 0) AS age_count,
          COALESCE(SUM(CASE WHEN \`age\` IS NOT NULL AND \`age\` > 0 THEN \`age\` ELSE 0 END), 0) AS age_sum,
          COALESCE(SUM(
            CASE
              WHEN JSON_EXTRACT(\`scoreSnapshot\`, '$[0].score') IS NOT NULL
               AND JSON_EXTRACT(\`scoreSnapshot\`, '$[1].score') IS NOT NULL
               AND JSON_UNQUOTE(JSON_EXTRACT(\`scoreSnapshot\`, '$[0].score')) = JSON_UNQUOTE(JSON_EXTRACT(\`scoreSnapshot\`, '$[1].score'))
              THEN 1
              ELSE 0
            END
          ), 0) AS tie_count
        FROM \`vocational_assessments\`
        GROUP BY \`catalogVersion\`
      `),
      db.execute(sql`
        SELECT
          \`catalogVersion\` AS catalog_version,
          \`resultProgram\` AS program,
          \`resultArea\` AS area,
          COUNT(*) AS cnt
        FROM \`vocational_assessments\`
        GROUP BY \`catalogVersion\`, \`resultProgram\`, \`resultArea\`
      `),
      db.execute(sql`
        SELECT
          sub.catalog_version AS catalog_version,
          sub.program AS program,
          COUNT(*) AS cnt
        FROM (
          SELECT
            \`catalogVersion\` AS catalog_version,
            COALESCE(JSON_UNQUOTE(JSON_EXTRACT(\`scoreSnapshot\`, '$[0].program')), \`resultProgram\`) AS program
          FROM \`vocational_assessments\`
        ) AS sub
        WHERE sub.program IS NOT NULL AND sub.program <> '' AND sub.program <> 'null'
        GROUP BY sub.catalog_version, sub.program
      `),
      db.execute(sql`
        SELECT
          sub.catalog_version AS catalog_version,
          sub.program AS program,
          COUNT(*) AS cnt
        FROM (
          SELECT
            \`catalogVersion\` AS catalog_version,
            JSON_UNQUOTE(JSON_EXTRACT(\`scoreSnapshot\`, '$[1].program')) AS program
          FROM \`vocational_assessments\`
          WHERE JSON_EXTRACT(\`scoreSnapshot\`, '$[1].program') IS NOT NULL
        ) AS sub
        WHERE sub.program IS NOT NULL AND sub.program <> '' AND sub.program <> 'null'
        GROUP BY sub.catalog_version, sub.program
      `),
      db.execute(sql`
        SELECT
          sub.catalog_version AS catalog_version,
          sub.program AS program,
          COUNT(*) AS cnt
        FROM (
          SELECT
            \`catalogVersion\` AS catalog_version,
            JSON_UNQUOTE(JSON_EXTRACT(\`scoreSnapshot\`, '$[2].program')) AS program
          FROM \`vocational_assessments\`
          WHERE JSON_EXTRACT(\`scoreSnapshot\`, '$[2].program') IS NOT NULL
        ) AS sub
        WHERE sub.program IS NOT NULL AND sub.program <> '' AND sub.program <> 'null'
        GROUP BY sub.catalog_version, sub.program
      `),
    ]);

    // Ola 2 (5 consultas <= connectionLimit: 5): áreas y desgloses demográficos (subconsulta plana para rangos de edad)
    const [areaRes, sexRes, ageRes, localityRes, educationAndIntentRes] = await Promise.all([
      db.execute(sql`
        SELECT
          \`catalogVersion\` AS catalog_version,
          \`resultArea\` AS area,
          COUNT(*) AS cnt
        FROM \`vocational_assessments\`
        GROUP BY \`catalogVersion\`, \`resultArea\`
      `),
      db.execute(sql`
        SELECT
          \`catalogVersion\` AS catalog_version,
          \`sex\` AS sex,
          COUNT(*) AS cnt
        FROM \`vocational_assessments\`
        GROUP BY \`catalogVersion\`, \`sex\`
      `),
      db.execute(sql`
        SELECT
          sub.catalog_version AS catalog_version,
          sub.age_group AS age_group,
          COUNT(*) AS cnt
        FROM (
          SELECT
            \`catalogVersion\` AS catalog_version,
            CASE
              WHEN \`age\` IS NOT NULL AND \`age\` > 0 AND \`age\` < 18 THEN '<18'
              WHEN \`age\` IS NOT NULL AND \`age\` >= 18 AND \`age\` <= 24 THEN '18–24'
              WHEN \`age\` IS NOT NULL AND \`age\` >= 25 AND \`age\` <= 34 THEN '25–34'
              WHEN \`age\` IS NOT NULL AND \`age\` >= 35 THEN '35+'
              WHEN \`ageGroup\` IN ('13-15', '16-18') THEN '<18'
              WHEN \`ageGroup\` = '19-25' THEN '18–24'
              WHEN \`ageGroup\` = '26+' THEN '25–34'
              ELSE 'No informado'
            END AS age_group
          FROM \`vocational_assessments\`
        ) AS sub
        GROUP BY sub.catalog_version, sub.age_group
      `),
      db.execute(sql`
        SELECT
          \`catalogVersion\` AS catalog_version,
          \`locality\` AS locality,
          COUNT(*) AS cnt
        FROM \`vocational_assessments\`
        GROUP BY \`catalogVersion\`, \`locality\`
      `),
      Promise.all([
        db.execute(sql`
          SELECT
            \`catalogVersion\` AS catalog_version,
            \`educationStatus\` AS education_status,
            COUNT(*) AS cnt
          FROM \`vocational_assessments\`
          GROUP BY \`catalogVersion\`, \`educationStatus\`
        `),
        db.execute(sql`
          SELECT
            \`catalogVersion\` AS catalog_version,
            \`studyIntent\` AS study_intent,
            COUNT(*) AS cnt
          FROM \`vocational_assessments\`
          GROUP BY \`catalogVersion\`, \`studyIntent\`
        `),
      ]),
    ]);

    const allSummaryRows = unwrapExecuteRows<SummaryRow>(summaryRes);
    const totalAll = allSummaryRows.reduce((acc, row) => acc + toSafeNumber(row.total), 0);

    const matchesFilter = <T extends { catalog_version: string }>(rows: T[]): T[] =>
      catalogVersionFilter ? rows.filter((r) => r.catalog_version === catalogVersionFilter) : rows;

    const summaryRows = matchesFilter(allSummaryRows);
    const programRows = matchesFilter(unwrapExecuteRows<ProgramRow>(programRes));
    const firstRows = matchesFilter(unwrapExecuteRows<PlacementRow>(firstRes));
    const secondRows = matchesFilter(unwrapExecuteRows<PlacementRow>(secondRes));
    const thirdRows = matchesFilter(unwrapExecuteRows<PlacementRow>(thirdRes));
    const areaRows = matchesFilter(unwrapExecuteRows<AreaRow>(areaRes));
    const sexRows = matchesFilter(unwrapExecuteRows<SexRow>(sexRes));
    const ageRows = matchesFilter(unwrapExecuteRows<AgeRow>(ageRes));
    const localityRows = matchesFilter(unwrapExecuteRows<LocalityRow>(localityRes));
    const educationRows = matchesFilter(unwrapExecuteRows<EducationRow>(educationAndIntentRes[0]));
    const studyIntentRows = matchesFilter(unwrapExecuteRows<StudyIntentRow>(educationAndIntentRes[1]));

    const buildCatalogView = (
      version: string,
      label: string,
      programNames: string[],
      programs: Record<string, { area: string }>,
      isConsolidated = false
    ): AggregatedCatalogView => {
      const total = summaryRows.reduce((acc, row) => acc + toSafeNumber(row.total), 0);
      const tieCount = summaryRows.reduce((acc, r) => acc + toSafeNumber(r.tie_count), 0);
      const tieRate = total > 0 ? Number(((tieCount / total) * 100).toFixed(1)) : 0;

      const totalWithAge = summaryRows.reduce((acc, r) => acc + toSafeNumber(r.age_count), 0);
      const sumAge = summaryRows.reduce((acc, r) => acc + toSafeNumber(r.age_sum), 0);
      const averageAge = totalWithAge > 0 ? Number((sumAge / totalWithAge).toFixed(1)) : 0;

      const progCounts: Record<string, number> = {};
      programRows.forEach((r) => {
        const prog = LEGACY_NAME_ALIASES[r.program] ?? r.program;
        progCounts[prog] = (progCounts[prog] || 0) + toSafeNumber(r.cnt);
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
        const prog = LEGACY_NAME_ALIASES[r.program] ?? r.program;
        firstCounts[prog] = (firstCounts[prog] || 0) + toSafeNumber(r.cnt);
      });
      const secondCounts: Record<string, number> = {};
      secondRows.forEach((r) => {
        const prog = LEGACY_NAME_ALIASES[r.program] ?? r.program;
        secondCounts[prog] = (secondCounts[prog] || 0) + toSafeNumber(r.cnt);
      });
      const thirdCounts: Record<string, number> = {};
      thirdRows.forEach((r) => {
        const prog = LEGACY_NAME_ALIASES[r.program] ?? r.program;
        thirdCounts[prog] = (thirdCounts[prog] || 0) + toSafeNumber(r.cnt);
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
        const canonicalArea = normalizeAnalyticsArea(r.area);
        areaCounts[canonicalArea] = (areaCounts[canonicalArea] || 0) + toSafeNumber(r.cnt);
      });
      const areaDistribution = Object.entries(areaCounts)
        .map(([labelKey, value]) => ({ label: labelKey, value }))
        .sort((a, b) => b.value - a.value);

      // Demográficos con Supresión Estricta N < 3 y Complementaria (S6); NO afecta al total general ni al ranking de carreras
      const sexCounts: Record<string, number> = {};
      sexRows.forEach((r) => {
        sexCounts[r.sex] = (sexCounts[r.sex] || 0) + toSafeNumber(r.cnt);
      });
      const sexDistribution = applyPrivacySuppression(
        Object.entries(sexCounts).map(([labelKey, value]) => ({ label: labelKey, value }))
      );

      const ageCounts: Record<string, number> = {};
      ageRows.forEach((r) => {
        ageCounts[r.age_group] = (ageCounts[r.age_group] || 0) + toSafeNumber(r.cnt);
      });
      const ageDistribution = applyPrivacySuppression(
        Object.entries(ageCounts).map(([labelKey, value]) => ({ label: labelKey, value }))
      );

      const localityCounts: Record<string, number> = {};
      localityRows.forEach((r) => {
        localityCounts[r.locality] = (localityCounts[r.locality] || 0) + toSafeNumber(r.cnt);
      });
      const localityDistribution = applyPrivacySuppression(
        Object.entries(localityCounts).map(([labelKey, value]) => ({ label: labelKey, value }))
      );

      const educationCounts: Record<string, number> = {};
      educationRows.forEach((r) => {
        educationCounts[r.education_status] = (educationCounts[r.education_status] || 0) + toSafeNumber(r.cnt);
      });
      const educationDistribution = applyPrivacySuppression(
        Object.entries(educationCounts).map(([labelKey, value]) => ({ label: labelKey, value }))
      );

      const studyIntentCounts: Record<string, number> = {};
      studyIntentRows.forEach((r) => {
        studyIntentCounts[r.study_intent] = (studyIntentCounts[r.study_intent] || 0) + toSafeNumber(r.cnt);
      });
      const studyIntentDistribution = applyPrivacySuppression(
        Object.entries(studyIntentCounts).map(([labelKey, value]) => ({ label: labelKey, value }))
      );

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
      buildCatalogView(activeVersion, "Oferta Educativa 2027 (13 Tecnicaturas Superiores)", PROGRAM_NAMES, PROGRAMS),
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
    console.error("[Database] Error al ejecutar analítica SQL agregada:", error);
    if (options?.throwOnError) {
      throw error;
    }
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
    const isRecord =
      typeof row.selections === "object" && row.selections !== null && !Array.isArray(row.selections);
    const recordKeys = isRecord ? Object.keys(row.selections as Record<string, string>) : [];

    const hasV2Shape =
      (Array.isArray(row.selections) && row.selections.length === QUESTIONS_V2.length) ||
      recordKeys.some((k) => /^q_[riasec][1-6]$/.test(k));

    const hasV3Shape =
      (Array.isArray(row.selections) && row.selections.length === QUESTIONS.length) ||
      recordKeys.some((k) => k.startsWith("q_enf_") || k.startsWith("q_sof_") || k.startsWith("q_at_"));

    const isV2 =
      hasV2Shape ||
      row.questionnaireVersion?.includes("36") ||
      (!hasV3Shape &&
        !row.questionnaireVersion?.includes("26") &&
        (row.catalogVersion?.includes("36") || row.engineVersion?.includes("v2")));

    const isV3 =
      !isV2 &&
      (hasV3Shape ||
        row.questionnaireVersion?.includes("26") ||
        row.engineVersion?.includes("v3"));

    const questionsList = isV3 ? QUESTIONS : isV2 ? QUESTIONS_V2 : LEGACY_QUESTIONS;
    const normalized = isV3
      ? normalizeSelections(row.selections)
      : isV2
      ? normalizeSelectionsV2(row.selections)
      : normalizeLegacySelections(row.selections);
    const indices = isV3
      ? selectionsToIndices(row.selections)
      : isV2
      ? v2SelectionsToIndices(row.selections)
      : legacySelectionsToIndices(row.selections);

    questionsList.forEach((question, qIndex) => {
      const selectedOptionId = normalized[question.id];
      const optionIndex = indices[qIndex];
      const isValidSelection = Number.isInteger(optionIndex) && optionIndex >= 0;

      const optId = isValidSelection ? (question.options[optionIndex]?.id ?? selectedOptionId ?? "") : "";
      const optLabel = isValidSelection
        ? isV3 || isV2
          ? (question.options[optionIndex]?.label ?? "")
          : getOptionLabelForQuestionnaireVersion(row.questionnaireVersion, qIndex, optionIndex)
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
