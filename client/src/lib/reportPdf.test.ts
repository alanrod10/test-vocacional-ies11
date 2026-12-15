import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  addImage: vi.fn(),
  addPage: vi.fn(),
  line: vi.fn(),
  roundedRect: vi.fn(),
  save: vi.fn(),
  setDrawColor: vi.fn(),
  setFillColor: vi.fn(),
  setFont: vi.fn(),
  setFontSize: vi.fn(),
  setTextColor: vi.fn(),
  splitTextToSize: vi.fn((text: string) => text.split("\n")),
  text: vi.fn(),
}));

vi.mock("jspdf", () => ({ jsPDF: vi.fn(() => mocks) }));

import { downloadVocationalReport } from "./reportPdf";

describe("informe PDF vocacional (Oferta Educativa 2027)", () => {
  it("compone y descarga un informe institucional con perfil, plan de estudios por año, bandas de afinidad, contacto oficial y crédito de autoría sin puntajes crudos", async () => {
    mocks.text.mockClear();
    mocks.save.mockClear();

    await downloadVocationalReport({
      participant: { name: "Ana Prueba", age: 18 },
      winner: { program: "TS en Desarrollo de Software", score: 91, area: "Informática y Tecnología" },
      topThree: [
        { program: "TS en Desarrollo de Software", score: 91, area: "Informática y Tecnología" },
        { program: "TS en Estadística de Salud", score: 82, area: "Salud y Atención a las Personas" },
        { program: "TS en Gestión de Energías Renovables", score: 70, area: "Energía, Ambiente y Seguridad" },
      ],
      profile: {
        area: "Informática y Tecnología",
        profile: "Diseña soluciones digitales.",
        graduateRole:
          "Al finalizar, podrás colaborar en el desarrollo, prueba y mantenimiento de soluciones digitales con criterios de calidad y trabajo colaborativo.",
        tasks: ["Construir interfaces y servicios", "Modelar datos de aplicaciones", "Probar y documentar funcionalidades"],
        subjects: ["Programación", "Bases de datos", "Desarrollo web y móvil"],
        field: "Empresas y trabajo remoto desde Jujuy y el NOA.",
        curriculum: {
          year1: ["Programación I", "Arquitectura de Computadoras"],
          year2: ["Base de Datos I", "Ingeniería de Software I"],
          year3: ["Desarrollo Móvil", "Práctica Profesionalizante III"],
        },
        interests: { R: 1, I: 5, A: 1, S: 0, E: 1, C: 2 },
      },
    });

    expect(mocks.text).toHaveBeenCalledWith(expect.arrayContaining([expect.stringContaining("Desarrollo de Software")]), expect.any(Number), expect.any(Number));
    expect(mocks.text).toHaveBeenCalledWith(expect.arrayContaining([expect.stringContaining("Programación")]), expect.any(Number), expect.any(Number));
    expect(mocks.text).toHaveBeenCalledWith(expect.arrayContaining([expect.stringContaining("Construir interfaces")]), expect.any(Number), expect.any(Number));
    expect(mocks.text).toHaveBeenCalledWith(expect.arrayContaining([expect.stringContaining("Afinidad Alta")]), expect.any(Number), expect.any(Number));
    expect(mocks.text).toHaveBeenCalledWith(expect.arrayContaining([expect.stringContaining("1.° año: Programación I")]), expect.any(Number), expect.any(Number));
    expect(mocks.text).toHaveBeenCalledWith("Desarrollo: Alan Bustamante · Estudiante de Ciencia de Datos e IA (IES N.° 11)", 15, 290.5);

    // Verificar que NINGÚN texto contenga "/100"
    const allCalls = mocks.text.mock.calls.map((call) => JSON.stringify(call[0]));
    const hasRawScore = allCalls.some((c) => c.includes("/100"));
    expect(hasRawScore).toBe(false);
    expect(allCalls.some((c) => c.includes("3886014588"))).toBe(true);
    expect(allCalls.some((c) => c.includes("Turno Mañana"))).toBe(true);
    expect(allCalls.some((c) => c.includes("Turno Noche"))).toBe(true);
    expect(allCalls.some((c) => c.includes("Del 14 al 29 de diciembre"))).toBe(true);
    expect(allCalls.some((c) => c.includes("nexo.jujuy.edu.ar"))).toBe(true);
    expect(allCalls.some((c) => c.includes("1. Ingresar a la Plataforma Nexo"))).toBe(true);
    expect(allCalls.some((c) => c.includes("Crear cuenta, usuario y contraseña"))).toBe(true);
    expect(allCalls.some((c) => c.includes("Completar la solicitud de preinscripción"))).toBe(true);
    expect(allCalls.some((c) => c.includes("JPG o PDF"))).toBe(true);
    expect(allCalls.some((c) => c.includes("título en trámite"))).toBe(true);
    expect(allCalls.some((c) => c.includes("finalización de estudios secundarios"))).toBe(true);
    expect(allCalls.some((c) => c.includes("Descargar o imprimir la constancia de preinscripción"))).toBe(true);
    expect(allCalls.some((c) => c.includes("2. Confirmar la preinscripción en el IES N.° 11"))).toBe(true);
    expect(allCalls.some((c) => c.includes("28, 29 y 30 de diciembre"))).toBe(true);
    expect(allCalls.some((c) => c.includes("7:30 a 12:00 h"))).toBe(true);
    expect(allCalls.some((c) => c.includes("14:00 a 19:00 h"))).toBe(true);
    expect(allCalls.some((c) => c.includes("constancia de preinscripción de Nexo impresa por duplicado"))).toBe(true);
    expect(allCalls.some((c) => c.includes("Bono contribución"))).toBe(true);
    expect(allCalls.some((c) => c.toLowerCase().includes("en los próximos días"))).toBe(false);
    expect(allCalls.some((c) => c.includes("lunes 14 a las 09:00"))).toBe(false);
    expect(allCalls.some((c) => c.includes("El cronograma y los requisitos"))).toBe(false);
    expect(allCalls.some((c) => c.includes("@ies11jujuy"))).toBe(true);

    expect(mocks.save).toHaveBeenCalledWith("informe-ies11-ana-prueba.pdf");
  });

  it("visibiliza empates en el PDF cuando dos carreras obtienen el mismo puntaje", async () => {
    mocks.text.mockClear();
    await downloadVocationalReport({
      participant: { name: "Carlos Empate", age: 19 },
      winner: { program: "TS en Desarrollo de Software", score: 85, area: "Informática y Tecnología" },
      topThree: [
        { program: "TS en Desarrollo de Software", score: 85, area: "Informática y Tecnología" },
        { program: "TS en Estadística de Salud", score: 85, area: "Salud y Atención a las Personas" },
        { program: "TS en Enfermería", score: 65, area: "Salud y Atención a las Personas" },
      ],
      profile: {
        area: "Informática y Tecnología",
        profile: "Diseña soluciones digitales.",
        graduateRole: "Rol de egreso.",
        tasks: ["Tarea 1"],
        subjects: ["Materia 1"],
        field: "Campo laboral",
        interests: { R: 1, I: 5, A: 1, S: 0, E: 1, C: 2 },
      },
    });

    const allCalls = mocks.text.mock.calls.map((call) => JSON.stringify(call[0]));
    const hasEmpateTag = allCalls.some((c) => c.includes("[Empate]"));
    expect(hasEmpateTag).toBe(true);
  });
});
