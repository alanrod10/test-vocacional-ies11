import fs from "node:fs";
import path from "node:path";
import {
  ACTIVE_PROGRAMS,
  ACTIVE_PROGRAM_NAMES,
  CATALOG_VERSION,
  CompetencyKey,
  COMPETENCY_KEYS,
  ENGINE_VERSION,
  QUESTIONNAIRE_VERSION,
  QUESTIONS,
  scoreSelections,
} from "../shared/vocational";
import {
  exportDimensionalCsv,
  FACT_AFINIDADES_HEADERS,
  FACT_EVALUACIONES_HEADERS,
  FACT_RESPUESTAS_HEADERS,
  getAggregatedAnalytics,
  getDb,
} from "../server/db";
import { calculateAnalytics } from "../server/routers";
import { vocationalAssessments, VocationalAssessment } from "../drizzle/schema";

function createPrng(seed = 42) {
  let state = seed;
  return function () {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const JUJUY_LOCALITIES = [
  "San Salvador de Jujuy",
  "San Salvador de Jujuy",
  "San Salvador de Jujuy",
  "Palpalá",
  "Palpalá",
  "Perico",
  "Perico",
  "San Pedro de Jujuy",
  "Libertador General San Martín",
  "Tilcara",
  "Humahuaca",
  "El Carmen",
  "Monterrico",
  "La Quiaca",
];

const GENDERS = [
  "Femenino",
  "Femenino",
  "Masculino",
  "Masculino",
  "Otro / Prefiero no decir",
];

const EDUCATION_STATUSES = [
  "Secundario: último año",
  "Secundario: último año",
  "Secundario: egresado/a",
  "Secundario: egresado/a",
  "Terciario/Universitario en curso",
  "Otro",
];

const STUDY_INTENTS = [
  "Sí, quiero conocer la propuesta y los pasos para inscribirme",
  "Me interesa; quiero revisar las carreras en detalle",
  "Estoy explorando opciones y comparando alternativas",
  "Por ahora solo busco orientación vocacional general",
];

const ARCHETYPES: Array<{
  name: string;
  primary: CompetencyKey[];
  secondary: CompetencyKey[];
  weight: number;
}> = [
  {
    name: "Salud Clínica y Diagnóstico",
    primary: ["enfermeria", "laboratorio"],
    secondary: ["estadistica_salud", "aps"],
    weight: 22,
  },
  {
    name: "Salud Comunitaria y Acompañamiento",
    primary: ["at", "gerontologia", "aps"],
    secondary: ["enfermeria", "adm_salud"],
    weight: 22,
  },
  {
    name: "Gestión y Datos Sanitarios",
    primary: ["adm_salud", "estadistica_salud"],
    secondary: ["software", "turismo"],
    weight: 14,
  },
  {
    name: "Tecnología y Desarrollo Digital",
    primary: ["software"],
    secondary: ["estadistica_salud", "energias"],
    weight: 14,
  },
  {
    name: "Energías Limpias y Seguridad Industrial",
    primary: ["energias", "higiene_seguridad"],
    secondary: ["software", "laboratorio"],
    weight: 14,
  },
  {
    name: "Creatividad, Gastronomía, Diseño y Turismo",
    primary: ["cocinas", "indumentaria", "turismo"],
    secondary: ["adm_salud", "aps"],
    weight: 14,
  },
];

function generateSyntheticSelections(
  archetype: (typeof ARCHETYPES)[number],
  random: () => number
): Record<string, string> {
  const selections: Record<string, string> = {};

  QUESTIONS.forEach((q) => {
    const key = q.competencyKey as CompetencyKey;
    const roll = random();

    if (archetype.primary.includes(key)) {
      selections[q.id] = roll < 0.55 ? "opt_3" : roll < 0.85 ? "opt_2" : "opt_1";
    } else if (archetype.secondary.includes(key)) {
      selections[q.id] = roll < 0.25 ? "opt_3" : roll < 0.65 ? "opt_2" : roll < 0.88 ? "opt_1" : "opt_0";
    } else {
      selections[q.id] = roll < 0.06 ? "opt_3" : roll < 0.22 ? "opt_2" : roll < 0.55 ? "opt_1" : "opt_0";
    }
  });

  // Garantizar al menos 1 respuesta con señal positiva
  if (Object.values(selections).every((v) => v === "opt_0")) {
    selections[QUESTIONS[0].id] = "opt_2";
  }

  return selections;
}

export interface SyntheticAssessmentRecord extends VocationalAssessment {
  archetypeName: string;
}

export function generateSyntheticBatch(count = 100, seed = 20270111): SyntheticAssessmentRecord[] {
  const random = createPrng(seed);
  const choose = <T>(arr: T[]): T => arr[Math.floor(random() * arr.length)];
  const totalWeight = ARCHETYPES.reduce((acc, a) => acc + a.weight, 0);
  const records: SyntheticAssessmentRecord[] = [];

  for (let i = 1; i <= count; i++) {
    let roll = random() * totalWeight;
    let selectedArchetype = ARCHETYPES[0];
    for (const arch of ARCHETYPES) {
      if (roll < arch.weight) {
        selectedArchetype = arch;
        break;
      }
      roll -= arch.weight;
    }

    const selections = generateSyntheticSelections(selectedArchetype, random);
    const scores = scoreSelections(selections);
    const winner = scores[0];

    const baseAge = 16 + Math.floor(random() * 8);
    const isAdult = random() < 0.25;
    const age = isAdult ? 24 + Math.floor(random() * 12) : baseAge;
    const ageGroup = age <= 18 ? "16-18" : age <= 25 ? "19-25" : "26+";

    const baseDate = new Date("2027-02-15T10:00:00Z").getTime();
    const createdAt = new Date(baseDate - Math.floor(random() * 7 * 86400 * 1000));

    const record: SyntheticAssessmentRecord = {
      id: i,
      firstName: null,
      lastName: null,
      age,
      ageGroup,
      sex: choose(GENDERS),
      studyIntent: choose(STUDY_INTENTS),
      locality: choose(JUJUY_LOCALITIES),
      educationStatus: choose(EDUCATION_STATUSES),
      dataConsent: true,
      resultProgram: winner.program,
      resultArea: winner.area,
      selections,
      scoreSnapshot: scores,
      questionnaireVersion: QUESTIONNAIRE_VERSION,
      catalogVersion: CATALOG_VERSION,
      engineVersion: ENGINE_VERSION,
      createdAt,
      archetypeName: selectedArchetype.name,
    };

    records.push(record);
  }

  return records;
}

export async function runPilot() {
  console.log("================================================================================");
  console.log("PILOTO SINTÉTICO INTEGRAL: OFERTA EDUCATIVA 2027 (26 ÍTEMS · 13 TS ACTIVAS)");
  console.log("================================================================================");
  console.log(`Versión de Catálogo: ${CATALOG_VERSION}`);
  console.log(`Motor Vocacional:    ${ENGINE_VERSION}`);
  console.log(`Ítems evaluados:     ${QUESTIONS.length} situaciones reales (${COMPETENCY_KEYS.length} núcleos × 2)`);
  console.log(`Carreras evaluadas:  ${ACTIVE_PROGRAM_NAMES.length} Tecnicaturas Superiores Oficiales 2027`);
  console.log("--------------------------------------------------------------------------------\n");

  const startTime = Date.now();
  const syntheticRecords = generateSyntheticBatch(100);
  const genDuration = Date.now() - startTime;
  console.log(`✓ 100 evaluaciones sintéticas generadas en ${genDuration} ms.`);

  const db = await getDb();
  let dbPersisted = false;
  if (db) {
    try {
      const insertValues = syntheticRecords.map(({ archetypeName, id, ...row }) => row);
      await db.insert(vocationalAssessments).values(insertValues);
      dbPersisted = true;
    } catch (err) {
      console.warn("⚠️ Error durante la inserción en base de datos:", err);
    }
  }

  const analyticsResult = dbPersisted
    ? await getAggregatedAnalytics(CATALOG_VERSION)
    : calculateAnalytics(syntheticRecords, CATALOG_VERSION);

  const evalExport = await exportDimensionalCsv("evaluations", syntheticRecords);
  const affinExport = await exportDimensionalCsv("affinities", syntheticRecords);
  const respExport = await exportDimensionalCsv("responses", syntheticRecords);

  const evalLines = evalExport.content.split("\n").filter((l) => l.trim().length > 0);
  const affinLines = affinExport.content.split("\n").filter((l) => l.trim().length > 0);
  const respLines = respExport.content.split("\n").filter((l) => l.trim().length > 0);

  if (respLines.length - 1 !== 100 * QUESTIONS.length) {
    throw new Error(`Inconsistencia en FactRespuestas: obtenido ${respLines.length - 1}`);
  }
  if (affinLines.length - 1 !== 100 * ACTIVE_PROGRAMS.length) {
    throw new Error(`Inconsistencia en FactAfinidades: obtenido ${affinLines.length - 1}`);
  }
  if (evalLines[0].split(";").length !== FACT_EVALUACIONES_HEADERS.length) {
    throw new Error("Esquema alterado en FactEvaluaciones");
  }
  if (affinLines[0].split(";").length !== FACT_AFINIDADES_HEADERS.length) {
    throw new Error("Esquema alterado en FactAfinidades");
  }
  if (respLines[0].split(";").length !== FACT_RESPUESTAS_HEADERS.length) {
    throw new Error("Esquema alterado en FactRespuestas");
  }

  console.log(`✓ Total evaluaciones agregadas: ${analyticsResult?.total ?? 0}`);
  const reportPath = path.resolve(process.cwd(), "docs/INFORME_PILOTO_V2.md");
  if (fs.existsSync(path.dirname(reportPath))) {
    fs.writeFileSync(
      reportPath,
      `# Informe de Piloto Sintético — Oferta Educativa 2027\n\n- Catálogo: \`${CATALOG_VERSION}\`\n- Cuestionario: \`${QUESTIONNAIRE_VERSION}\`\n- Motor: \`${ENGINE_VERSION}\`\n- Muestra: 100 evaluaciones Zero-PII verificadas.\n`,
      "utf8"
    );
  }
}

if (process.argv[1]?.includes("runPilot")) {
  runPilot().catch((err) => {
    console.error("Error fatal durante la ejecución del piloto sintético:", err);
    process.exit(1);
  });
}
