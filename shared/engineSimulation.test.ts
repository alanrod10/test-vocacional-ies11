import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ACTIVE_PROGRAMS,
  ACTIVE_PROGRAM_NAMES,
  CATALOG_VERSION,
  COMPETENCY_KEYS,
  ENGINE_VERSION,
  getAnchorScores,
  getInterestProfile,
  getInterestProfileLegacy,
  hasScorableSignal,
  hasScorableSignalLegacy,
  hasScorableSignalV2,
  INSTITUTIONAL_BROCHURE,
  INTEREST_KEYS,
  LEGACY_QUESTIONS,
  OFFICIAL_AREA_KEYS,
  PROGRAM_CATALOG,
  QUESTIONNAIRE_VERSION,
  QUESTIONS,
  QUESTIONS_V2,
  RETIRED_PROGRAMS,
  scoreSelections,
  scoreSelectionsLegacy,
  scoreSelectionsV2,
} from "./vocational";
import { formatSimulationReport, runEngineSimulation } from "../scripts/simulateEngine";

describe("Laboratorio Psicométrico — Oferta Educativa 2027 (Motor v3 · 26 Situaciones · 13 Carreras)", () => {
  describe("1. Integridad del Catálogo Oficial 2027 y PDFs Estáticos", () => {
    it("verifica las 13 tecnicaturas activas, 7 retiradas, 6 áreas oficiales y existencia de los 14 PDFs", () => {
      expect(CATALOG_VERSION).toBe("2027.01-oferta-13");
      expect(QUESTIONNAIRE_VERSION).toBe("2027.01-escenarios-26");
      expect(ENGINE_VERSION).toBe("2027.01-v3-competencias");

      expect(ACTIVE_PROGRAMS).toHaveLength(13);
      expect(ACTIVE_PROGRAM_NAMES).toHaveLength(13);
      expect(RETIRED_PROGRAMS).toHaveLength(7);
      expect(PROGRAM_CATALOG).toHaveLength(20);
      expect(OFFICIAL_AREA_KEYS).toHaveLength(6);

      const brochureFile = path.resolve(
        process.cwd(),
        "client/public",
        INSTITUTIONAL_BROCHURE.pdfUrl.replace(/^\//, "")
      );
      expect(fs.existsSync(brochureFile)).toBe(true);
      expect(fs.statSync(brochureFile).size).toBeGreaterThan(1_000_000);

      for (const program of ACTIVE_PROGRAMS) {
        expect(OFFICIAL_AREA_KEYS).toContain(program.area);
        expect(program.competencyKey).toBeDefined();
        expect(program.curriculum.year1.length).toBeGreaterThan(0);
        expect(program.curriculum.year2.length).toBeGreaterThan(0);
        expect(program.curriculum.year3.length).toBeGreaterThan(0);
        expect(program.pdfUrl.startsWith("/oferta-2027/")).toBe(true);

        const pdfPath = path.resolve(process.cwd(), "client/public", program.pdfUrl.replace(/^\//, ""));
        expect(fs.existsSync(pdfPath)).toBe(true);
        expect(fs.statSync(pdfPath).size).toBeGreaterThan(500_000);
      }
    });
  });

  describe("2. Estructura del Instrumento v3 (26 Micro-Escenarios Situacionales) y Control de Señal", () => {
    it("verifica 26 situaciones intercaladas en dos rondas de 13 con 4 opciones graduadas (opt_0..opt_3)", () => {
      expect(QUESTIONS).toHaveLength(26);

      // Ronda 1 (1..13) = task; Ronda 2 (14..26) = context; cada ronda cubre las 13 competencias sin repetir
      const round1 = QUESTIONS.slice(0, 13);
      const round2 = QUESTIONS.slice(13, 26);

      expect(new Set(round1.map((q) => q.competencyKey)).size).toBe(13);
      expect(new Set(round2.map((q) => q.competencyKey)).size).toBe(13);
      expect(round1.every((q) => q.itemRole === "task")).toBe(true);
      expect(round2.every((q) => q.itemRole === "context")).toBe(true);

      // Distancia mínima >= 11 ítems entre los dos escenarios de una misma carrera
      COMPETENCY_KEYS.forEach((key) => {
        const indices = QUESTIONS.map((q, idx) => (q.competencyKey === key ? idx : -1)).filter((idx) => idx >= 0);
        expect(indices).toHaveLength(2);
        expect(indices[1] - indices[0]).toBeGreaterThanOrEqual(11);
      });

      QUESTIONS.forEach((q, idx) => {
        expect(q.numericId).toBe(idx + 1);
        expect(q.options).toHaveLength(4);
        expect(q.options.map((o) => o.id)).toEqual(["opt_0", "opt_1", "opt_2", "opt_3"]);
        expect(q.options[0].neutral).toBe(true);
      });
    });

    it("detecta cero señal cuando se responde opt_0 ('No es para mí') en las 26 situaciones y atenúa respuestas planas opt_1", () => {
      const allZero = QUESTIONS.map(() => 0);
      expect(hasScorableSignal(allZero)).toBe(false);
      expect(Object.values(getInterestProfile(allZero)).every((val) => val === 0)).toBe(true);
      expect(scoreSelections(allZero).every((r) => r.score === 0)).toBe(true);

      const allLow: Record<string, string> = {};
      QUESTIONS.forEach((q) => {
        allLow[q.id] = "opt_1";
      });
      expect(hasScorableSignal(allLow)).toBe(true);
      const lowRanking = scoreSelections(allLow);
      // Respuestas planas en "Me interesa poco" no deben inflarse falsamente como Afinidad Alta (>= 70)
      expect(lowRanking[0].score).toBeLessThan(70);
    });
  });

  describe("3. Recuperación Exacta 13/13 de Arquetipos Ideales y Sensibilidad Local", () => {
    it("recupera 13/13 tecnicaturas activas en el 1.er puesto cuando el perfil ideal marca sus 2 situaciones en opt_3", () => {
      for (const program of ACTIVE_PROGRAMS) {
        const cleanArchetype: Record<string, string> = {};
        const noisyArchetype: Record<string, string> = {};

        QUESTIONS.forEach((q) => {
          const isTarget = q.competencyKey === program.competencyKey;
          cleanArchetype[q.id] = isTarget ? "opt_3" : "opt_0";
          noisyArchetype[q.id] = isTarget ? "opt_3" : "opt_1";
        });

        const cleanRanking = scoreSelections(cleanArchetype);
        expect(cleanRanking[0].id).toBe(program.id);
        expect(cleanRanking[0].program).toBe(program.name);
        expect(cleanRanking[0].score).toBeGreaterThanOrEqual(90);
        expect(cleanRanking[0].score).toBeGreaterThan(cleanRanking[1].score);

        const noisyRanking = scoreSelections(noisyArchetype);
        expect(noisyRanking[0].id).toBe(program.id);
        expect(noisyRanking[0].program).toBe(program.name);
        expect(noisyRanking[0].score).toBeGreaterThan(noisyRanking[1].score);
      }
    });

    it("modificar una sola respuesta eleva de forma suave y monótona la carrera asociada sin saltos erráticos", () => {
      const base: Record<string, string> = {};
      QUESTIONS.forEach((q) => {
        base[q.id] = q.competencyKey === "enfermeria" ? "opt_3" : "opt_1";
      });
      const modified = { ...base, q_sof_1: "opt_3" };

      const baseScores = scoreSelections(base);
      const modScores = scoreSelections(modified);

      const sofBase = baseScores.find((s) => s.id === "ts_desarrollo_software")!;
      const sofMod = modScores.find((s) => s.id === "ts_desarrollo_software")!;

      expect(sofMod.score).toBeGreaterThan(sofBase.score);
      expect(modScores[0].id).toBe("ts_enfermeria");
    });
  });

  describe("4. Simulación de Monte Carlo (N = 10.000) — Paridad Estricta y Control de Empates", () => {
    it("verifica que TODAS las 13 carreras obtengan entre 5,0% y 10,5% de Top-1 y empates exactos < 5%", () => {
      const simulation = runEngineSimulation(10000, 12345);

      console.log("\n" + formatSimulationReport(simulation) + "\n");

      expect(simulation.totalSimulations).toBe(10000);
      expect(simulation.programs).toHaveLength(13);
      expect(simulation.expectedPercentage).toBeCloseTo(7.69, 2);

      // Tasa de empates exactos en 1.er puesto estrictamente menor al 5%
      expect(simulation.exactTiesPercentage).toBeLessThan(5.0);

      // Ninguna carrera bloqueada ni sobrerrepresentada: las 13 dentro de [5.0%, 10.5%]
      for (const prog of simulation.programs) {
        expect(prog.top1Percentage).toBeGreaterThanOrEqual(5.0);
        expect(prog.top1Percentage).toBeLessThanOrEqual(10.5);
        expect(prog.top3Percentage).toBeGreaterThan(15.0);
      }
    }, 30000);
  });

  describe("5. Retrocompatibilidad con Cuestionarios Históricos (v2 de 36 ítems y v1 de 14 ítems)", () => {
    it("mantiene operativos QUESTIONS_V2 (36 ítems) y LEGACY_QUESTIONS (14 ítems) para auditoría y exportación histórica", () => {
      expect(QUESTIONS_V2).toHaveLength(36);
      INTEREST_KEYS.forEach((key) => {
        expect(QUESTIONS_V2.filter((q) => q.options[0].interests[key] === 1)).toHaveLength(6);
      });
      expect(hasScorableSignalV2(QUESTIONS_V2.map(() => 1))).toBe(false);
      expect(scoreSelectionsV2(QUESTIONS_V2.map(() => 0))).toHaveLength(13);

      const allLegacyNeutral = LEGACY_QUESTIONS.map((q) => q.options.length - 1);
      expect(hasScorableSignalLegacy(allLegacyNeutral)).toBe(false);
      expect(Object.values(getInterestProfileLegacy(allLegacyNeutral)).every((v) => v === 0)).toBe(true);
      expect(Object.values(getAnchorScores(allLegacyNeutral)).every((v) => v === 0)).toBe(true);
      expect(scoreSelectionsLegacy(LEGACY_QUESTIONS.map(() => 0))).toHaveLength(13);
    });
  });
});
