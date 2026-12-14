import { INSTITUTIONAL_INFO, INSTITUTION_INFO, PROGRAMS, type ProgramProfile } from "@shared/vocational";
import { detectTies, getAffinityBand } from "./affinityBands";

type RankingItem = { program: string; score: number; area: string };

export type VocationalReport = {
  participant: { name: string; age: number };
  winner: RankingItem;
  topThree: RankingItem[];
  profile: Partial<ProgramProfile> & {
    area: string;
    profile: string;
    graduateRole: string;
    tasks: string[];
    subjects: string[];
    field: string;
  };
};

async function fetchAsDataUrl(url: string) {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function safeFileName(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}

export async function downloadVocationalReport(report: VocationalReport) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const navy = "#102D54";
  const blue = "#1976B7";
  const soft = "#EAF6FF";
  const pageBottomLimit = 274; // Reserva margen seguro para el pie de autoría en y=285..292
  let y = 18;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageBottomLimit) {
      doc.addPage();
      y = 18;
    }
  };

  const logo = await fetchAsDataUrl("/logo-ies11-jujuy.jpg");
  if (logo) doc.addImage(logo, "JPEG", 15, 12, 20, 20);
  doc.setFillColor(navy);
  doc.roundedRect(40, 12, 155, 20, 4, 4, "F");
  doc.setTextColor("#FFFFFF");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13.5);
  doc.text("Informe de orientación vocacional · Oferta 2027", 46, 20.5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text("IES N.° 11 · Jujuy · «De Jujuy al Mundo» · 13 Tecnicaturas Superiores", 46, 27);
  y = 42;

  const addTitle = (title: string) => {
    ensureSpace(16);
    doc.setFillColor(soft);
    doc.roundedRect(15, y - 5, 180, 9, 2, 2, "F");
    doc.setTextColor(blue);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(title, 19, y + 1);
    y += 10.5;
  };

  const addText = (text: string, emphasis = false, fontSize = 9.5) => {
    doc.setTextColor(navy);
    doc.setFont("helvetica", emphasis ? "bold" : "normal");
    doc.setFontSize(fontSize);
    const lines: string[] = doc.splitTextToSize(text, 172);
    const lineHeight = fontSize <= 8.5 ? 4.3 : 4.8;
    ensureSpace(lines.length * lineHeight + 3);
    doc.text(lines, 19, y);
    y += lines.length * lineHeight + 3.2;
  };

  addTitle("Datos de la consulta");
  addText(`Nombre: ${report.participant.name}`);
  addText(`Edad: ${report.participant.age} años`);
  addText(`Fecha de emisión: ${new Date().toLocaleDateString("es-AR", { dateStyle: "long" })}`);

  const ties = detectTies(report.topThree);
  const winnerTie = ties[0] && report.topThree[0]?.score === report.topThree[1]?.score;
  const winnerTieNote = winnerTie ? " · [Empate en 1.er lugar]" : "";

  const winnerTurno = report.profile.turno ?? PROGRAMS[report.winner.program]?.turno;

  const metadataParts = [
    `Área oficial: ${report.winner.area}`,
    `Nivel: ${getAffinityBand(report.winner.score)}${winnerTieNote}`,
    ...(winnerTurno ? [`Turno ${winnerTurno}`] : []),
    `Duración: ${report.profile.duration ?? "3 años · Título oficial"}`,
    ...(report.profile.curriculum?.totalHoursLabel
      ? [`Carga horaria: ${report.profile.curriculum.totalHoursLabel}`]
      : []),
    ...(report.profile.resolution ? [report.profile.resolution] : []),
  ];

  addTitle("Afinidad vocacional principal");
  addText(report.winner.program.replace(/^TS en /, ""), true, 11);
  addText(`${metadataParts.join(" · ")}.`);

  addTitle("Perfil profesional oficial (Oferta Educativa 2027)");
  addText(report.profile.professionalProfile ?? report.profile.profile);

  addTitle("Alcances y rol profesional al egresar");
  addText(report.profile.graduateRole);

  addTitle("Tareas y competencias destacadas");
  addText(report.profile.tasks.map((task) => `• ${task}`).join("\n"));

  addTitle("Espacios curriculares clave");
  addText(report.profile.subjects.map((subject) => `• ${subject}`).join("\n"));

  if (report.profile.curriculum?.year1?.length) {
    addTitle("Estructura curricular oficial (resumen por año)");
    addText(`1.° año: ${report.profile.curriculum.year1.join(" · ")}`, false, 8.5);
    if (report.profile.curriculum.year2?.length) {
      addText(`2.° año: ${report.profile.curriculum.year2.join(" · ")}`, false, 8.5);
    }
    if (report.profile.curriculum.year3?.length) {
      addText(`3.° año: ${report.profile.curriculum.year3.join(" · ")}`, false, 8.5);
    }
  }

  addTitle("Campo ocupacional en Jujuy y la región");
  addText(report.profile.field);

  // Tabla comparativa Top 3 con anchos fijos acotados a 180 mm (sin desborde horizontal)
  addTitle("Comparativa de tus 3 afinidades destacadas");
  report.topThree.forEach((item, index) => {
    const tieTag = ties[index] ? " · [Empate]" : "";
    const linkedProfile = PROGRAMS[item.program];
    const turnoTag = linkedProfile?.turno ? ` · Turno ${linkedProfile.turno}` : "";
    const headerLine = `${index + 1}. ${item.program.replace(/^TS en /, "")} — ${getAffinityBand(item.score)}${turnoTag}${tieTag}`;
    const detailLine = linkedProfile
      ? `Área: ${item.area} | Materias troncales: ${linkedProfile.subjects.slice(0, 2).join(", ")} | Salida laboral: ${linkedProfile.field}`
      : `Área: ${item.area}`;

    addText(headerLine, true, 9.5);
    addText(detailLine, false, 8.5);
  });

  if (ties.some(Boolean)) {
    addText(
      "Nota sobre empates: las tecnicaturas señaladas con [Empate] obtuvieron el mismo nivel de afinidad según tus respuestas; te sugerimos explorar los planes de estudio de ambas opciones.",
      false,
      8.5
    );
  }

  addTitle("Información institucional, preinscripción y contacto · Oferta 2027");
  addText(`${INSTITUTION_INFO.name} («${INSTITUTION_INFO.motto ?? "De Jujuy al Mundo"}»). ${INSTITUTION_INFO.offer}`);
  addText(
    `${INSTITUTIONAL_INFO.preinscripcion.titulo} — 1.ª etapa online (Plataforma ${INSTITUTIONAL_INFO.preinscripcion.plataformaNombre}): ${INSTITUTIONAL_INFO.preinscripcion.periodo}, ${INSTITUTIONAL_INFO.preinscripcion.periodoDetallado.toLowerCase()} en ${INSTITUTIONAL_INFO.preinscripcion.plataformaDominio} (requiere crear usuario y contraseña).`,
    true,
    9
  );
  addText(
    `Requisitos digitalizados: ${INSTITUTIONAL_INFO.preinscripcion.requisitosDigitales.join(" ")}`,
    false,
    8.5
  );
  addText(
    `Documentación presencial: ${INSTITUTIONAL_INFO.preinscripcion.aviso}`,
    false,
    8.5
  );
  addText(
    `Dirección y canales oficiales: ${INSTITUTIONAL_INFO.direccion} · Tel. ${INSTITUTIONAL_INFO.telefono} (solo llamadas) · Facebook: ${INSTITUTIONAL_INFO.facebook.url} · Instagram: ${INSTITUTIONAL_INFO.instagram.handle} (${INSTITUTIONAL_INFO.instagram.url})`,
    false,
    8.5
  );
  addText(
    "Este informe orienta tu exploración vocacional a partir de tus intereses en situaciones reales. Podés consultar y descargar los planes de estudio completos (PDF) de las 13 carreras en https://test-vocacional-ies11.vercel.app/.",
    false,
    8.5
  );

  // Pie institucional unificado en la página final (respetando margen A4 estricto)
  doc.setDrawColor(blue);
  doc.line(15, 285, 195, 285);
  doc.setTextColor("#5D7487");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text("Desarrollo: Alan Bustamante · Estudiante de Ciencia de Datos e IA (IES N.° 11)", 15, 290.5);

  doc.save(`informe-ies11-${safeFileName(report.participant.name || "ingresante")}.pdf`);
}
