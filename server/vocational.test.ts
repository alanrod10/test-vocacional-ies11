import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ACTIVE_PROGRAMS,
  ACTIVE_PROGRAM_IDS,
  ACTIVE_PROGRAM_NAMES,
  CATALOG_VERSION,
  COMPETENCY_KEYS,
  ENGINE_VERSION,
  filterProgramsByAreaAndTurno,
  getAnchorScores,
  getInterestProfile,
  hasScorableSignal,
  INSTITUTIONAL_BROCHURE,
  INSTITUTIONAL_INFO,
  INSTITUTION_INFO,
  INTEREST_KEYS,
  LEGACY_PROGRAM_NAMES,
  NEUTRAL_RESPONSE_LABEL,
  normalizeSelections,
  OFFICIAL_AREA_KEYS,
  OPTION_ANCHORS,
  PROGRAM_CATALOG,
  PROGRAM_NAMES,
  PROGRAMS,
  QUESTIONNAIRE_VERSION,
  QUESTIONS,
  RETIRED_PROGRAM,
  RETIRED_PROGRAMS,
  scoreSelections,
  selectionsToIndices,
  TURNOS_CURSADO,
} from "../shared/vocational";
import { calculateAnalytics } from "./routers";

describe("motor vocacional — Oferta Educativa 2027 (13 TS · 26 situaciones)", () => {
  it("incluye las 13 tecnicaturas activas oficiales 2027, las 6 áreas oficiales, planes de 1.º a 3.er año y los 14 PDFs estáticos", () => {
    expect(CATALOG_VERSION).toBe("2027.01-oferta-13");
    expect(QUESTIONNAIRE_VERSION).toBe("2027.01-escenarios-26");
    expect(ENGINE_VERSION).toBe("2027.01-v3-competencias");

    expect(PROGRAM_NAMES).toHaveLength(13);
    expect(ACTIVE_PROGRAM_NAMES).toHaveLength(13);
    expect(LEGACY_PROGRAM_NAMES).toHaveLength(13);
    expect(OFFICIAL_AREA_KEYS).toHaveLength(6);
    expect(PROGRAM_CATALOG).toHaveLength(20);

    // Estados de catálogo: 13 activas + 7 retiradas
    expect(PROGRAM_CATALOG.filter((p) => p.status === "activa")).toHaveLength(13);
    expect(PROGRAM_CATALOG.filter((p) => p.status === "retirada")).toHaveLength(7);
    expect(RETIRED_PROGRAMS).toHaveLength(7);
    expect(RETIRED_PROGRAMS).toContain(RETIRED_PROGRAM);

    // Carreras retiradas no compiten en el catálogo activo 2027
    expect(PROGRAM_NAMES).not.toContain("TS en Ciencia de Datos e Inteligencia Artificial");
    expect(PROGRAM_NAMES).not.toContain("TS en Asistencia Odontológica");
    expect(PROGRAM_NAMES).not.toContain("TS en Tecnología de los Alimentos");
    expect(PROGRAM_NAMES).not.toContain("TS en Hotelería");
    expect(PROGRAM_NAMES).not.toContain("TS en Museología");
    expect(PROGRAM_NAMES).not.toContain("TS en Guía de Turismo");
    expect(PROGRAM_NAMES).not.toContain("TS en Museología y Gestión Patrimonial");

    // Carreras activas 2027 verificadas con plan curricular de 3 años y PDF oficial físico
    expect(PROGRAM_NAMES).toContain("TS en Acompañamiento Terapéutico");
    expect(PROGRAM_NAMES).toContain("TS en Desarrollo de Software");
    expect(PROGRAM_NAMES).toContain("TS en Laboratorio de Análisis Clínicos");

    const brochureDiskPath = path.resolve(
      process.cwd(),
      "client/public",
      INSTITUTIONAL_BROCHURE.pdfUrl.replace(/^\//, "")
    );
    expect(fs.existsSync(brochureDiskPath)).toBe(true);

    PROGRAM_NAMES.forEach((programName) => {
      const program = PROGRAMS[programName];
      expect(OFFICIAL_AREA_KEYS).toContain(program.area);
      expect(INTEREST_KEYS.every((key) => Number.isFinite(program.interests[key]))).toBe(true);
      expect(program.subjects.length).toBeGreaterThanOrEqual(3);
      expect(program.tasks.length).toBeGreaterThanOrEqual(3);
      expect(program.graduateRole.length).toBeGreaterThan(80);
      expect(program.professionalProfile.length).toBeGreaterThan(250);
      expect(program.curriculum.year1.length).toBeGreaterThan(0);
      expect(program.curriculum.year2.length).toBeGreaterThan(0);
      expect(program.curriculum.year3.length).toBeGreaterThan(0);
      expect(program.pdfUrl.startsWith("/oferta-2027/")).toBe(true);

      const pdfDiskPath = path.resolve(
        process.cwd(),
        "client/public",
        program.pdfUrl.replace(/^\//, "")
      );
      expect(fs.existsSync(pdfDiskPath)).toBe(true);
    });

    // IDs estables en preguntas y opciones (26 situaciones reales · 4 opciones graduadas)
    expect(QUESTIONS).toHaveLength(26);
    expect(QUESTIONS.every((q) => typeof q.id === "string" && q.id.startsWith("q_"))).toBe(true);
    expect(
      QUESTIONS.every(
        (q) =>
          q.options.length === 4 &&
          q.options[0].id === "opt_0" &&
          q.options[0].neutral === true &&
          q.options[1].id === "opt_1" &&
          q.options[2].id === "opt_2" &&
          q.options[3].id === "opt_3"
      )
    ).toBe(true);

    // OPTION_ANCHORS conserva compatibilidad histórica para las 13 carreras vigentes
    expect(Object.keys(OPTION_ANCHORS).length).toBeGreaterThan(0);
    expect(ACTIVE_PROGRAM_IDS.every((pId) => Object.values(OPTION_ANCHORS).flat().includes(pId))).toBe(true);
  });

  it("retrocompatibilidad: traduce array de índices posicionales (0..3) a IDs estables y produce idénticos puntajes", () => {
    const positionalArray = Array(QUESTIONS.length).fill(3);
    const normalized = normalizeSelections(positionalArray);

    expect(typeof normalized).toBe("object");
    expect(normalized.q_enf_1).toBe("opt_3");
    expect(normalized.q_est_2).toBe("opt_3");

    const recoveredIndices = selectionsToIndices(normalized);
    expect(recoveredIndices).toEqual(positionalArray);

    const scoresFromArray = scoreSelections(positionalArray);
    const scoresFromNormalized = scoreSelections(normalized);
    expect(scoresFromArray).toEqual(scoresFromNormalized);
    expect(scoresFromArray.slice(0, 3)).toEqual(scoresFromNormalized.slice(0, 3));
    expect(scoresFromArray[0].score).toBeGreaterThan(0);
  });

  it("distingue nítidamente una afinidad tecnológica (Desarrollo de Software) de una sanitaria (Enfermería)", () => {
    const techMap: Record<string, string> = {};
    QUESTIONS.forEach((q) => {
      techMap[q.id] = q.competencyKey === "software" ? "opt_3" : "opt_0";
    });
    const techRanking = scoreSelections(techMap);

    const healthMap: Record<string, string> = {};
    QUESTIONS.forEach((q) => {
      healthMap[q.id] = q.competencyKey === "enfermeria" ? "opt_3" : "opt_0";
    });
    const healthRanking = scoreSelections(healthMap);

    expect(techRanking[0].program).toBe("TS en Desarrollo de Software");
    expect(techRanking[0].area).toBe("Informática y Tecnología");
    expect(techRanking[0].score).toBeGreaterThanOrEqual(90);

    expect(healthRanking[0].program).toBe("TS en Enfermería");
    expect(healthRanking[0].area).toBe("Salud y Atención a las Personas");
    expect(healthRanking[0].score).toBeGreaterThanOrEqual(90);

    expect(techRanking[0].program).not.toBe(healthRanking[0].program);
  });

  it("devuelve un ranking completo de las 13 carreras activas sin incluir carreras retiradas", () => {
    const scores = scoreSelections(Array(QUESTIONS.length).fill(2));
    expect(scores).toHaveLength(13);
    expect(new Set(scores.map((item) => item.program)).size).toBe(13);
    expect(scores.some((item) => item.program === "TS en Ciencia de Datos e Inteligencia Artificial")).toBe(false);
    expect(scores.some((item) => item.program === "TS en Guía de Turismo")).toBe(false);
    expect(scores.some((item) => item.program === "TS en Acompañamiento Terapéutico")).toBe(true);
  });

  it("conserva getAnchorScores acotado a [0, 100] sobre el catálogo legado para retrocompatibilidad", () => {
    const anchors = getAnchorScores(Array(14).fill(0));
    expect(Object.values(anchors).every((score) => score >= 0 && score <= 100)).toBeTruthy();
    expect(anchors["TS en Enfermería"]).toBeGreaterThan(0);
    expect(anchors["ts_enfermeria"]).toBeGreaterThan(0);
  });

  it("valida la estructura balanceada de 26 micro-escenarios (exactamente 2 por núcleo competencial: 1 task y 1 context)", () => {
    expect(QUESTIONS).toHaveLength(26);
    COMPETENCY_KEYS.forEach((key) => {
      const items = QUESTIONS.filter((q) => q.competencyKey === key);
      expect(items).toHaveLength(2);
      expect(items.some((q) => q.itemRole === "task")).toBe(true);
      expect(items.some((q) => q.itemRole === "context")).toBe(true);
    });
  });

  it("ofrece la alternativa base 'No es para mí' (opt_0) que produce cero señal cuando se marca en las 26 situaciones", () => {
    const neutralSelections = QUESTIONS.map((question) => question.options.findIndex((option) => option.neutral));
    expect(neutralSelections.every((idx) => idx === 0)).toBe(true);
    expect(QUESTIONS.every((question) => question.options[0].label === NEUTRAL_RESPONSE_LABEL && question.options[0].neutral)).toBe(true);
    expect(Object.values(getInterestProfile(neutralSelections)).every((value) => value === 0)).toBe(true);
    expect(hasScorableSignal(neutralSelections)).toBe(false);
    expect(scoreSelections(neutralSelections).every((item) => item.score === 0)).toBe(true);
    expect(hasScorableSignal([3, ...neutralSelections.slice(1)])).toBe(true);
  });

  it("calcula KPIs, ranking y distribuciones de analítica para la Oferta Educativa 2027 (13 carreras)", () => {
    const rows = [
      {
        id: 1,
        firstName: "Ana",
        lastName: "Pérez",
        age: 17,
        sex: "Femenino",
        locality: "San Salvador de Jujuy",
        educationStatus: "Secundario: último año",
        studyIntent: "Sí, definitivamente",
        dataConsent: true,
        resultProgram: "TS en Desarrollo de Software",
        resultArea: "Informática y Tecnología",
        selections: {},
        scoreSnapshot: [
          { program: "TS en Desarrollo de Software", score: 96, area: "Informática y Tecnología" },
          { program: "TS en Estadística de Salud", score: 78, area: "Salud y Atención a las Personas" },
          { program: "TS en Gestión de Energías Renovables", score: 69, area: "Energía, Ambiente y Seguridad" },
        ],
        catalogVersion: CATALOG_VERSION,
        createdAt: new Date(),
      },
      {
        id: 2,
        firstName: "Luis",
        lastName: "Gómez",
        age: 21,
        sex: "Masculino",
        locality: "Palpalá",
        educationStatus: "Egresé del secundario",
        studyIntent: "Sí, probablemente",
        dataConsent: true,
        resultProgram: "TS en Desarrollo de Software",
        resultArea: "Informática y Tecnología",
        selections: {},
        scoreSnapshot: [
          { program: "TS en Desarrollo de Software", score: 94, area: "Informática y Tecnología" },
          { program: "TS en Higiene y Seguridad", score: 75, area: "Energía, Ambiente y Seguridad" },
          { program: "TS en Enfermería", score: 68, area: "Salud y Atención a las Personas" },
        ],
        catalogVersion: CATALOG_VERSION,
        createdAt: new Date(),
      },
      {
        id: 3,
        firstName: "Sol",
        lastName: "Díaz",
        age: 37,
        sex: "Femenino",
        locality: "San Salvador de Jujuy",
        educationStatus: "Estudio o trabajo actualmente",
        studyIntent: "Aún no lo decido",
        dataConsent: true,
        resultProgram: "TS en Enfermería",
        resultArea: "Salud y Atención a las Personas",
        selections: {},
        scoreSnapshot: [
          { program: "TS en Enfermería", score: 95, area: "Salud y Atención a las Personas" },
          { program: "TS en Acompañamiento Terapéutico", score: 82, area: "Salud y Atención a las Personas" },
          { program: "TS en Desarrollo de Software", score: 60, area: "Informática y Tecnología" },
        ],
        catalogVersion: CATALOG_VERSION,
        createdAt: new Date(),
      },
    ] as any;
    const analytics = calculateAnalytics(rows);

    expect(analytics.totalAll).toBe(3);
    expect(analytics.total).toBe(3);
    expect(analytics.averageAge).toBe(25);
    expect(analytics.catalogViews).toHaveLength(1);
    expect(analytics.catalogViews[0]).toMatchObject({
      total: 3,
      programCount: 13,
      topProgram: { program: "TS en Desarrollo de Software", count: 2 },
    });
  });

  it("asigna un turno de cursado válido a las 13 tecnicaturas activas (2 Mañana, 5 Tarde, 6 Noche)", () => {
    expect(ACTIVE_PROGRAMS).toHaveLength(13);

    ACTIVE_PROGRAMS.forEach((program) => {
      expect(TURNOS_CURSADO).toContain(program.turno);
    });

    const manana = ACTIVE_PROGRAMS.filter((p) => p.turno === "Mañana");
    const tarde = ACTIVE_PROGRAMS.filter((p) => p.turno === "Tarde");
    const noche = ACTIVE_PROGRAMS.filter((p) => p.turno === "Noche");

    expect(manana).toHaveLength(2);
    expect(tarde).toHaveLength(5);
    expect(noche).toHaveLength(6);
    expect(manana.length + tarde.length + noche.length).toBe(13);

    expect(manana.map((p) => p.name).sort()).toEqual([
      "TS en Cocinas Regionales y Cultura Alimentaria",
      "TS en Desarrollo de Software",
    ]);
    expect(tarde.map((p) => p.name).sort()).toEqual([
      "TS en Acompañamiento Terapéutico",
      "TS en Administración de Servicios de Salud",
      "TS en Diseño de Indumentaria",
      "TS en Enfermería",
      "TS en Turismo",
    ]);
    expect(noche.map((p) => p.name).sort()).toEqual([
      "TS en Agente Sanitario y Promotor de la Salud",
      "TS en Estadística de Salud",
      "TS en Gerontología",
      "TS en Gestión de Energías Renovables",
      "TS en Higiene y Seguridad",
      "TS en Laboratorio de Análisis Clínicos",
    ]);
  });

  it("centraliza INSTITUTIONAL_INFO con la Preinscripción 2027 en 2 pasos (Plataforma Nexo + confirmación presencial), afiche oficial y canales de contacto", () => {
    const pre = INSTITUTIONAL_INFO.preinscripcion;
    expect(pre.titulo).toBe("Preinscripción 2027");
    expect(pre.etapa).toBe("Preinscripción 2027 en 2 pasos (Plataforma Nexo + confirmación presencial)");
    expect(pre.periodo).toBe("Del 14 al 29 de diciembre");
    expect(pre.plataformaNombre).toBe("Nexo");
    expect(pre.plataformaDominio).toBe("nexo.jujuy.edu.ar");
    expect(pre.plataformaUrl).toBe("https://nexo.jujuy.edu.ar");
    expect(pre.aficheUrl).toBe("/preinscripcion-nexo-2027.jpeg");

    // Paso 1: 4 pasos ordenados de preinscripción online en Nexo
    expect(pre.paso1.titulo).toBe("1. Ingresar a la Plataforma Nexo");
    expect(pre.paso1.periodo).toBe("Del 14 al 29 de diciembre");
    expect(pre.paso1.pasos).toHaveLength(4);
    expect(pre.paso1.pasos[0]).toContain("Crear cuenta, usuario y contraseña");
    expect(pre.paso1.pasos[1]).toContain("Completar la solicitud de preinscripción");
    expect(pre.paso1.pasos[2]).toContain("JPG");
    expect(pre.paso1.pasos[2]).toContain("PDF");
    expect(pre.paso1.pasos[2]).toContain("DNI");
    expect(pre.paso1.pasos[2]).toContain("título en trámite");
    expect(pre.paso1.pasos[2]).toContain("finalización de estudios secundarios");
    expect(pre.paso1.pasos[3]).toContain("Descargar o imprimir la constancia de preinscripción");

    // Paso 2: confirmación presencial en el IES N.° 11 con fechas, horarios y requisitos
    expect(pre.paso2.titulo).toBe("2. Confirmar la preinscripción en el IES N.° 11");
    expect(pre.paso2.fechas).toBe("28, 29 y 30 de diciembre");
    expect(pre.paso2.horarioManana).toBe("7:30 a 12:00 h");
    expect(pre.paso2.horarioTarde).toBe("14:00 a 19:00 h");
    expect(pre.paso2.cronograma).toContain("28, 29 y 30 de diciembre");
    expect(pre.paso2.cronograma).toContain("7:30 a 12:00 h");
    expect(pre.paso2.cronograma).toContain("14:00 a 19:00 h");
    expect(pre.paso2.cronograma).toContain("Alvear 1151");
    expect(pre.paso2.requisitos).toHaveLength(2);
    expect(pre.paso2.requisitos[0]).toContain("constancia de preinscripción de Nexo impresa por duplicado");
    expect(pre.paso2.requisitos[1]).toContain("Bono contribución");

    // Ausencia de avisos obsoletos en todos los textos sincronizados
    const serializedPre = JSON.stringify({
      pre,
      studentInfo: INSTITUTIONAL_BROCHURE.studentInfo,
      enrolment: INSTITUTION_INFO.enrolment,
    }).toLowerCase();
    expect(serializedPre).not.toContain("en los próximos días");
    expect(serializedPre).not.toContain("lunes 14 a las 09:00");
    expect(serializedPre).not.toContain("el cronograma y los requisitos");

    const aficheDiskPath = path.resolve(
      process.cwd(),
      "client/public",
      pre.aficheUrl.replace(/^\//, "")
    );
    expect(fs.existsSync(aficheDiskPath)).toBe(true);
    expect(fs.statSync(aficheDiskPath).size).toBeGreaterThan(50_000);

    expect(INSTITUTIONAL_INFO.direccion).toContain("Alvear 1151");
    expect(INSTITUTIONAL_INFO.mapsUrl).toBe("https://maps.app.goo.gl/oKueb8FwJAL14fZn9");
    expect(INSTITUTIONAL_INFO.telefono).toBe("3886014588");
    expect(INSTITUTIONAL_INFO.telefonoUrl).toBe("tel:3886014588");
    expect(INSTITUTIONAL_INFO.facebook.url).toContain("facebook.com");
    expect(INSTITUTIONAL_INFO.instagram.handle).toBe("@ies11jujuy");
    expect(INSTITUTIONAL_INFO.instagram.url).toBe("https://www.instagram.com/ies11jujuy/");
  });

  it("filtra correctamente las tecnicaturas por área y turno combinado", () => {
    expect(filterProgramsByAreaAndTurno(ACTIVE_PROGRAMS, "ALL", "ALL")).toHaveLength(13);
    expect(filterProgramsByAreaAndTurno(ACTIVE_PROGRAMS, "ALL", "Mañana")).toHaveLength(2);
    expect(filterProgramsByAreaAndTurno(ACTIVE_PROGRAMS, "ALL", "Tarde")).toHaveLength(5);
    expect(filterProgramsByAreaAndTurno(ACTIVE_PROGRAMS, "ALL", "Noche")).toHaveLength(6);

    const saludNoche = filterProgramsByAreaAndTurno(
      ACTIVE_PROGRAMS,
      "Salud y Atención a las Personas",
      "Noche"
    );
    expect(saludNoche).toHaveLength(4);

    const informaticaNoche = filterProgramsByAreaAndTurno(
      ACTIVE_PROGRAMS,
      "Informática y Tecnología",
      "Noche"
    );
    expect(informaticaNoche).toHaveLength(0);
  });
});
