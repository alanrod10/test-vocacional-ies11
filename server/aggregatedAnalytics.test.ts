import { describe, expect, it } from "vitest";
import { calculateAnalytics } from "./routers";
import { CATALOG_VERSION } from "../shared/vocational";
import { SUPPRESSED_LABEL } from "./privacySuppression";

describe("Analítica agregada y supresión de privacidad (AG-12 · Oferta 2027)", () => {
  it("el payload es 100% agregado y no contiene registros ni nombres individuales", () => {
    const syntheticData = [
      {
        id: 1,
        firstName: "María",
        lastName: "Aramayo",
        age: 18,
        sex: "Femenino",
        locality: "San Salvador de Jujuy",
        educationStatus: "Secundario: último año",
        studyIntent: "Sí, definitivamente",
        dataConsent: true,
        resultProgram: "TS en Enfermería",
        resultArea: "Salud y Atención a las Personas",
        selections: { q_enf_1: "opt_3", q_sof_1: "opt_1" },
        scoreSnapshot: [
          { program: "TS en Enfermería", score: 95, area: "Salud y Atención a las Personas" },
          { program: "TS en Desarrollo de Software", score: 70, area: "Informática y Tecnología" },
        ],
        catalogVersion: CATALOG_VERSION,
        createdAt: new Date(),
      },
      {
        id: 2,
        firstName: "Carlos",
        lastName: "Mamani",
        age: 22,
        sex: "Masculino",
        locality: "Palpalá",
        educationStatus: "Egresé del secundario",
        studyIntent: "Sí, probablemente",
        dataConsent: true,
        resultProgram: "TS en Desarrollo de Software",
        resultArea: "Informática y Tecnología",
        selections: { q_enf_1: "opt_1", q_sof_1: "opt_3" },
        scoreSnapshot: [
          { program: "TS en Desarrollo de Software", score: 90, area: "Informática y Tecnología" },
          { program: "TS en Enfermería", score: 80, area: "Salud y Atención a las Personas" },
        ],
        catalogVersion: CATALOG_VERSION,
        createdAt: new Date(),
      },
    ] as any;

    const result = calculateAnalytics(syntheticData);

    expect(result).toHaveProperty("total");
    expect(result).toHaveProperty("ranking");
    expect(result).toHaveProperty("areaDistribution");
    expect(result).toHaveProperty("sexDistribution");
    expect(result).toHaveProperty("ageDistribution");
    expect(result).toHaveProperty("localityDistribution");
    expect(result).toHaveProperty("catalogViews");

    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain("María");
    expect(serialized).not.toContain("Aramayo");
    expect(serialized).not.toContain("Carlos");
    expect(serialized).not.toContain("Mamani");
    expect(serialized).not.toContain("selections");
  });

  it("suprime grupos demográficos con N = 2 y aplica supresión complementaria", () => {
    const syntheticData: any[] = [];
    let id = 1;

    for (let i = 0; i < 10; i++) {
      syntheticData.push({
        id: id++,
        age: 20,
        sex: "Femenino",
        locality: "San Salvador de Jujuy",
        educationStatus: "Secundario: último año",
        resultProgram: "TS en Enfermería",
        resultArea: "Salud y Atención a las Personas",
        scoreSnapshot: [{ program: "TS en Enfermería", score: 90, area: "Salud y Atención a las Personas" }],
        catalogVersion: CATALOG_VERSION,
      });
    }

    for (let i = 0; i < 5; i++) {
      syntheticData.push({
        id: id++,
        age: 22,
        sex: "Masculino",
        locality: "Palpalá",
        educationStatus: "Secundario: último año",
        resultProgram: "TS en Enfermería",
        resultArea: "Salud y Atención a las Personas",
        scoreSnapshot: [{ program: "TS en Enfermería", score: 90, area: "Salud y Atención a las Personas" }],
        catalogVersion: CATALOG_VERSION,
      });
    }

    for (let i = 0; i < 2; i++) {
      syntheticData.push({
        id: id++,
        age: 25,
        sex: "Femenino",
        locality: "Perico",
        educationStatus: "Secundario: último año",
        resultProgram: "TS en Enfermería",
        resultArea: "Salud y Atención a las Personas",
        scoreSnapshot: [{ program: "TS en Enfermería", score: 90, area: "Salud y Atención a las Personas" }],
        catalogVersion: CATALOG_VERSION,
      });
    }

    const result = calculateAnalytics(syntheticData);
    const localityDist = result.localityDistribution;

    const pericoItem = localityDist.find((item) => item.label === "Perico");
    expect(pericoItem).toBeUndefined();

    const otrosItem = localityDist.find((item) => item.label === SUPPRESSED_LABEL);
    expect(otrosItem).toBeDefined();
    expect(otrosItem?.value).toBe(7); // 2 de Perico + 5 de Palpalá

    const sanSalvadorItem = localityDist.find((item) => item.label === "San Salvador de Jujuy");
    expect(sanSalvadorItem?.value).toBe(10);
  });

  it("consolida y clasifica correctamente las evaluaciones dentro de la Oferta Educativa 2027 (13 tecnicaturas), incluyendo alias históricos", () => {
    const syntheticData = [
      {
        id: 1,
        resultProgram: "TS en Desarrollo de Software",
        resultArea: "Informática y Tecnología",
        catalogVersion: CATALOG_VERSION,
        scoreSnapshot: [{ program: "TS en Desarrollo de Software", score: 90, area: "Informática y Tecnología" }],
      },
      {
        id: 2,
        // Verifica normalización automática desde el alias histórico al nombre oficial 2027
        resultProgram: "TS en Acompañante Terapéutico",
        resultArea: "Salud y Bienestar",
        catalogVersion: CATALOG_VERSION,
        scoreSnapshot: [{ program: "TS en Acompañante Terapéutico", score: 85, area: "Salud y Bienestar" }],
      },
      {
        id: 3,
        resultProgram: "TS en Enfermería",
        resultArea: "Salud y Atención a las Personas",
        catalogVersion: CATALOG_VERSION,
        scoreSnapshot: [{ program: "TS en Enfermería", score: 92, area: "Salud y Atención a las Personas" }],
      },
    ] as any;

    const result = calculateAnalytics(syntheticData);
    const officialView = result.catalogViews.find((v) => v.version === CATALOG_VERSION);

    expect(officialView?.total).toBe(3);
    expect(officialView?.programCount).toBe(13);

    const atRow = officialView?.ranking.find((r) => r.program === "TS en Acompañamiento Terapéutico");
    expect(atRow).toBeDefined();
    expect(atRow?.count).toBe(1);
  });

  it("calcula la frecuencia y tasa de empates en el 1.er lugar", () => {
    const syntheticData = [
      {
        id: 1,
        resultProgram: "TS en Enfermería",
        resultArea: "Salud y Atención a las Personas",
        catalogVersion: CATALOG_VERSION,
        scoreSnapshot: [
          { program: "TS en Enfermería", score: 90, area: "Salud y Atención a las Personas" },
          { program: "TS en Desarrollo de Software", score: 90, area: "Informática y Tecnología" },
        ],
      },
      {
        id: 2,
        resultProgram: "TS en Enfermería",
        resultArea: "Salud y Atención a las Personas",
        catalogVersion: CATALOG_VERSION,
        scoreSnapshot: [
          { program: "TS en Enfermería", score: 95, area: "Salud y Atención a las Personas" },
          { program: "TS en Desarrollo de Software", score: 80, area: "Informática y Tecnología" },
        ],
      },
    ] as any;

    const result = calculateAnalytics(syntheticData);
    const officialView = result.catalogViews.find((v) => v.version === CATALOG_VERSION);

    expect(officialView?.tieCount).toBe(1);
    expect(officialView?.tieRate).toBe(50.0);
  });
});
