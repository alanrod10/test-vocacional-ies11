import { describe, expect, it } from "vitest";
import { buildTopAffinityComparison } from "./topAffinityComparison";

describe("comparación de afinidades principales (Oferta 2027)", () => {
  it("preserva el orden, los puntajes, planes de estudio y PDFs oficiales de las tres tecnicaturas con bandas", () => {
    const rows = buildTopAffinityComparison([
      { program: "TS en Desarrollo de Software", score: 91, area: "Informática y Tecnología" },
      { program: "TS en Estadística de Salud", score: 83, area: "Salud y Atención a las Personas" },
      { program: "TS en Gestión de Energías Renovables", score: 76, area: "Energía, Ambiente y Seguridad" },
    ]);

    expect(rows).toHaveLength(3);
    expect(rows[0]).toMatchObject({
      position: 1,
      program: "TS en Desarrollo de Software",
      score: 91,
      band: "Afinidad Alta",
      isTie: false,
      area: "Informática y Tecnología",
      turno: "Mañana",
      pdfUrl: "/oferta-2027/desarrollo-de-software.pdf",
    });
    expect(rows[1].turno).toBe("Noche");
    expect(rows[2].turno).toBe("Noche");
    expect(
      rows.every(
        (row) =>
          row.focus.length > 40 &&
          row.subjects.length === 2 &&
          row.field.length > 30 &&
          row.curriculum.year1.length > 0 &&
          row.curriculum.year2.length > 0 &&
          row.curriculum.year3.length > 0
      )
    ).toBe(true);
  });

  it("identifica empates en el Top 3 y asigna la banda correspondiente (incluyendo alias históricos activos)", () => {
    const rows = buildTopAffinityComparison([
      { program: "TS en Desarrollo de Software", score: 85, area: "Informática y Tecnología" },
      { program: "TS en Estadísticas de Salud", score: 85, area: "Salud y Atención a las Personas" },
      { program: "TS en Enfermería", score: 60, area: "Salud y Atención a las Personas" },
    ]);

    expect(rows).toHaveLength(3);
    expect(rows[0].isTie).toBe(true);
    expect(rows[1].isTie).toBe(true);
    expect(rows[2].isTie).toBe(false);
    expect(rows[0].band).toBe("Afinidad Alta");
    expect(rows[1].band).toBe("Afinidad Alta");
    expect(rows[2].band).toBe("Afinidad Media");
  });

  it("omite tecnicaturas retiradas o inexistentes sin inventar datos comparativos", () => {
    expect(buildTopAffinityComparison([{ program: "Inexistente", score: 0, area: "Ninguna" }])).toEqual([]);
    expect(
      buildTopAffinityComparison([
        { program: "TS en Ciencia de Datos e Inteligencia Artificial", score: 90, area: "Informática y Tecnología" },
      ])
    ).toEqual([]);
  });
});
