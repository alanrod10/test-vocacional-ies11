import { describe, expect, it } from "vitest";
import { generateSyntheticBatch } from "../scripts/runPilotV2";
import {
  exportDimensionalCsv,
  FACT_AFINIDADES_HEADERS,
  FACT_EVALUACIONES_HEADERS,
  FACT_RESPUESTAS_HEADERS,
} from "./db";
import { calculateAnalytics } from "./routers";
import {
  ACTIVE_PROGRAM_NAMES,
  CATALOG_VERSION,
  ENGINE_VERSION,
  QUESTIONNAIRE_VERSION,
  QUESTIONS,
  QUESTIONS_V2,
} from "../shared/vocational";

describe("Piloto sintético integral — Oferta Educativa 2027 (Motor v3 · 26 ítems · 13 TS)", () => {
  it("genera un lote de 100 evaluaciones sintéticas con 26 situaciones reales y Zero-PII", () => {
    const batch = generateSyntheticBatch(100);

    expect(batch).toHaveLength(100);

    for (const record of batch) {
      // Validación Zero-PII
      expect(record.firstName).toBeNull();
      expect(record.lastName).toBeNull();

      // Validación de versiones 2027
      expect(record.catalogVersion).toBe(CATALOG_VERSION);
      expect(record.engineVersion).toBe(ENGINE_VERSION);
      expect(record.questionnaireVersion).toBe(QUESTIONNAIRE_VERSION);

      // Validación de 26 ítems en selections
      const selectionKeys = Object.keys(record.selections as Record<string, string>);
      expect(selectionKeys).toHaveLength(26);

      // Validación de 13 tecnicaturas activas en el snapshot
      expect(record.scoreSnapshot).toHaveLength(13);
      expect(ACTIVE_PROGRAM_NAMES).toContain(record.resultProgram);
    }
  });

  it("exporta las tres tablas dimensionales con columnas fijas y cardinalidad exacta (incluyendo cohortes mixtas v2 + v3)", async () => {
    const batch = generateSyntheticBatch(100);

    const factEval = await exportDimensionalCsv("evaluations", batch);
    const factAffin = await exportDimensionalCsv("affinities", batch);
    const factResp = await exportDimensionalCsv("responses", batch);

    const evalLines = factEval.content.split("\n").filter((l) => l.trim().length > 0);
    const affinLines = factAffin.content.split("\n").filter((l) => l.trim().length > 0);
    const respLines = factResp.content.split("\n").filter((l) => l.trim().length > 0);

    // Cantidad de filas de datos para las 100 evaluaciones 2027
    expect(evalLines.length - 1).toBe(100);
    expect(affinLines.length - 1).toBe(100 * 13); // 1.300 filas
    expect(respLines.length - 1).toBe(100 * QUESTIONS.length); // 2.600 filas

    // Cantidad de columnas fijas intacta para Power BI
    expect(evalLines[0].split(";").length).toBe(FACT_EVALUACIONES_HEADERS.length); // 15
    expect(affinLines[0].split(";").length).toBe(FACT_AFINIDADES_HEADERS.length); // 8
    expect(respLines[0].split(";").length).toBe(FACT_RESPUESTAS_HEADERS.length); // 7

    // Verificar compatibilidad mixta con una fila histórica v2 (36 ítems RIASEC en TiDB)
    const historicalV2Selections = Object.fromEntries(QUESTIONS_V2.map((q) => [q.id, "opt_like"]));
    const mixedBatch = [
      batch[0],
      {
        ...batch[1],
        id: 999,
        questionnaireVersion: "2026.10-riasec-36",
        catalogVersion: "2026.10-oficial-18",
        engineVersion: "v2-similitud-pura",
        selections: historicalV2Selections,
      },
    ];
    const mixedResp = await exportDimensionalCsv("responses", mixedBatch as any);
    const mixedRespLines = mixedResp.content.split("\n").filter((l) => l.trim().length > 0);
    expect(mixedRespLines.length - 1).toBe(26 + 36); // 62 filas combinadas sin romper el esquema

    expect(factResp.content).not.toContain("Carlos");
    expect(factResp.content).not.toContain("María");
  });

  it("calcula analítica agregada para la Oferta Educativa 2027 sin revelar PII", () => {
    const batch = generateSyntheticBatch(100);
    const analytics = calculateAnalytics(batch, CATALOG_VERSION);

    expect(analytics.total).toBe(100);
    expect(analytics.version).toBe(CATALOG_VERSION);
    expect(analytics.programCount).toBe(13);
    expect(analytics.tieCount).toBeGreaterThanOrEqual(0);
    expect(analytics.tieRate).toBeGreaterThanOrEqual(0);
    expect(analytics.averageAge).toBeGreaterThan(0);

    expect(analytics.catalogViews.some((v) => v.version === CATALOG_VERSION)).toBe(true);

    const serialized = JSON.stringify(analytics);
    expect(serialized).not.toContain("firstName");
    expect(serialized).not.toContain("lastName");
  });
});
