import React, { useMemo, useState } from "react";
import {
  ACTIVE_PROGRAMS,
  AREA_META,
  INSTITUTIONAL_BROCHURE,
  OFFICIAL_AREA_KEYS,
  getAreaMeta,
  type AreaKey,
  type ProgramCurriculum,
  type ProgramProfile,
} from "@shared/vocational";
import {
  Award,
  BookOpen,
  Building2,
  Check,
  Clock,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  HeartHandshake,
  MapPin,
  MessageCircle,
  Phone,
  Sparkles,
  Users,
  X,
} from "lucide-react";

export function CurriculumTabs({
  curriculum,
  accentColor = "#1976b7",
}: {
  curriculum: ProgramCurriculum;
  accentColor?: string;
}) {
  const [activeYear, setActiveYear] = useState<"year1" | "year2" | "year3">("year1");

  const years = [
    { key: "year1" as const, label: "1.º Año", items: curriculum.year1 },
    { key: "year2" as const, label: "2.º Año", items: curriculum.year2 },
    { key: "year3" as const, label: "3.º Año", items: curriculum.year3 },
  ];

  const currentItems = curriculum[activeYear] ?? [];
  const totalSubjects =
    (curriculum.year1?.length ?? 0) +
    (curriculum.year2?.length ?? 0) +
    (curriculum.year3?.length ?? 0);

  return (
    <div className="rounded-2xl border border-[#cfe8f8] bg-[#f8fcff] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div>
          <p className="font-display text-sm font-extrabold text-[#102d54]">
            Estructura Curricular Oficial ({totalSubjects} espacios)
          </p>
          {curriculum.totalHoursLabel && (
            <p className="text-xs font-semibold text-[#526064]">
              Carga horaria oficial: {curriculum.totalHoursLabel}
            </p>
          )}
        </div>
        <div className="inline-flex rounded-xl border border-[#cfe8f8] bg-white p-1">
          {years.map((yr) => {
            const isSelected = activeYear === yr.key;
            return (
              <button
                key={yr.key}
                type="button"
                onClick={() => setActiveYear(yr.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                  isSelected
                    ? "text-white shadow-2xs"
                    : "text-[#526064] hover:bg-[#edf7fd] hover:text-[#102d54]"
                }`}
                style={isSelected ? { backgroundColor: accentColor } : undefined}
              >
                {yr.label} ({yr.items.length})
              </button>
            );
          })}
        </div>
      </div>

      <ol className="mt-2 grid gap-2 sm:grid-cols-2">
        {currentItems.map((subject, idx) => (
          <li
            key={`${activeYear}-${subject}-${idx}`}
            className="flex items-start gap-2.5 rounded-xl border border-[#e3f0f8] bg-white px-3 py-2 text-xs font-bold leading-snug text-[#1e3545]"
          >
            <span
              className="mt-0.5 inline-grid h-5 w-5 shrink-0 place-items-center rounded-md text-[10px] font-black text-white"
              style={{ backgroundColor: accentColor }}
            >
              {idx + 1}
            </span>
            <span>{subject}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function ProgramDetailModal({
  program,
  onClose,
}: {
  program: ProgramProfile | null;
  onClose: () => void;
}) {
  if (!program) return null;
  const meta = getAreaMeta(program.area);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#08182f]/65 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Plan de estudios de ${program.name}`}
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[2rem] border border-[#bfe8ff] bg-white p-6 shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold"
              style={{ backgroundColor: meta.soft, color: meta.color }}
            >
              <span>{meta.icon}</span>
              {program.area}
            </span>
            <h3 className="mt-2.5 font-display text-2xl font-black leading-tight text-[#102d54] sm:text-3xl">
              {program.name}
            </h3>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-bold text-[#526064]">
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#edf7fd] px-2.5 py-1 text-[#155f98]">
                <Clock size={13} /> {program.duration}
              </span>
              {program.curriculum.totalHoursLabel && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#f2f6f9] px-2.5 py-1">
                  {program.curriculum.totalHoursLabel}
                </span>
              )}
              {program.resolution && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#f2f6f9] px-2.5 py-1">
                  {program.resolution}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle de la carrera"
            className="inline-grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#d9e6ee] bg-white text-[#526064] transition hover:bg-[#f0f7fc] hover:text-[#102d54]"
          >
            <X size={20} />
          </button>
        </div>

        <div className="mt-5 space-y-2.5">
          {program.motto && (
            <p className="inline-flex items-center gap-1.5 rounded-full bg-[#edf7fd] px-3 py-1 text-xs font-extrabold italic text-[#155f98]">
              «{program.motto}»
            </p>
          )}
          <p className="text-sm leading-relaxed text-[#405f73]">{program.professionalProfile}</p>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#e3f0f8] bg-[#f8fcff] p-4">
            <p className="mb-2 text-xs font-black uppercase tracking-wider text-[#155f98]">
              Alcances y qué harás al egresar
            </p>
            <ul className="space-y-2">
              {program.tasks.map((task) => (
                <li key={task} className="flex gap-2 text-xs leading-relaxed text-[#405f73]">
                  <Check size={14} className="mt-0.5 shrink-0 text-[#0e8a7d]" strokeWidth={3} />
                  <span>{task}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-[#e3f0f8] bg-[#f8fcff] p-4">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#155f98]">
              <MapPin size={14} /> Salida laboral en Jujuy y la región
            </p>
            <p className="text-xs leading-relaxed text-[#405f73]">{program.occupationalField}</p>
            <p className="mt-3 text-[11px] font-semibold text-[#5d7487]">
              {program.graduateRole}
            </p>
          </div>
        </div>

        <div className="mt-5">
          <CurriculumTabs curriculum={program.curriculum} accentColor={meta.color} />
        </div>

        <div className="mt-6 flex flex-col gap-3 border-t border-[#e3f0f8] pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2.5">
            <a
              href={program.pdfUrl}
              download={program.pdfFilename}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#102d54] px-4 py-2.5 font-display text-xs font-extrabold text-white shadow-xs transition hover:bg-[#194073] sm:text-sm"
            >
              <Download size={16} />
              Descargar PDF oficial de la carrera ({program.pdfSizeLabel})
            </a>
            <a
              href={program.pdfUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#1976b7]/30 bg-white px-4 py-2.5 font-display text-xs font-extrabold text-[#155f98] transition hover:bg-[#edf7fd] sm:text-sm"
            >
              <ExternalLink size={16} />
              Abrir PDF
            </a>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl px-4 py-2 text-xs font-bold text-[#526064] hover:bg-[#f2f6f9]"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}

export function InstitutionalContactBanner() {
  return (
    <div className="rounded-[1.85rem] border border-[#bfe8ff] bg-gradient-to-r from-[#102d54] via-[#143a6b] to-[#195d99] p-6 text-white shadow-md sm:p-7">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-[#bfe8ff]">
            <Sparkles size={13} /> Canales Oficiales · Ingreso 2027
          </p>
          <h3 className="mt-2 font-display text-xl font-black sm:text-2xl">
            ¿Querés consultar inscripciones, horarios o requisitos?
          </h3>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#d8efff] sm:text-sm">
            Comunicate directamente con el <strong>Instituto de Educación Superior N.° 11</strong> ({INSTITUTIONAL_BROCHURE.address}) a través de su línea oficial o su página institucional de Facebook.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <a
            href={INSTITUTIONAL_BROCHURE.whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-[#10a979] px-5 py-3 font-display text-xs font-black text-white shadow-[0_4px_0_#0a7553] transition hover:-translate-y-0.5 sm:text-sm"
          >
            <MessageCircle size={18} />
            WhatsApp / Tel. {INSTITUTIONAL_BROCHURE.phone}
          </a>
          <a
            href={INSTITUTIONAL_BROCHURE.facebookUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 font-display text-xs font-black text-[#102d54] shadow-[0_4px_0_#b9d8ef] transition hover:-translate-y-0.5 sm:text-sm"
          >
            <ExternalLink size={17} />
            Facebook · {INSTITUTIONAL_BROCHURE.facebookLabel}
          </a>
        </div>
      </div>
    </div>
  );
}

export function OfertaEducativa2027Section({
  onStartTestClick,
}: {
  onStartTestClick?: () => void;
}) {
  const [activeTab, setActiveTab] = useState<"careers" | "institution">("careers");
  const [selectedArea, setSelectedArea] = useState<AreaKey | "ALL">("ALL");
  const [modalProgram, setModalProgram] = useState<ProgramProfile | null>(null);

  const areaCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: ACTIVE_PROGRAMS.length };
    OFFICIAL_AREA_KEYS.forEach((area) => {
      counts[area] = ACTIVE_PROGRAMS.filter((p) => p.area === area).length;
    });
    return counts;
  }, []);

  const filteredPrograms = useMemo(() => {
    if (selectedArea === "ALL") return ACTIVE_PROGRAMS;
    return ACTIVE_PROGRAMS.filter((p) => p.area === selectedArea);
  }, [selectedArea]);

  return (
    <section
      id="oferta-2027"
      aria-labelledby="oferta-2027-heading"
      className="mt-14 scroll-mt-24 border-t border-[#cfe8f8] pt-12"
    >
      {/* Tarjeta Destacada del Folleto Institucional 2027 */}
      <div className="overflow-hidden rounded-[2.2rem] border border-[#bfe8ff] bg-gradient-to-br from-[#0e294d] via-[#143b6d] to-[#1967a8] p-6 text-white shadow-[0_20px_55px_rgba(16,45,84,0.2)] sm:p-9">
        <div className="grid gap-6 lg:grid-cols-[1.35fr_0.85fr] lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-black uppercase tracking-[0.15em] text-[#bfe8ff]">
                <GraduationCap size={15} /> Oferta Educativa 2027
              </span>
              <span className="inline-flex items-center rounded-full bg-[#75cff7]/25 px-3 py-1 text-xs font-extrabold text-white">
                «{INSTITUTIONAL_BROCHURE.motto}»
              </span>
            </div>
            <h2
              id="oferta-2027-heading"
              className="mt-3 font-display text-3xl font-black tracking-[-0.04em] sm:text-4xl"
            >
              13 Tecnicaturas Superiores Oficiales
            </h2>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#dff3ff] sm:text-base">
              Carreras públicas de <strong>3 años con título oficial</strong> y gestión estatal en San Salvador de Jujuy. Explorá los planes de estudio completos año por año y descargá los folletos oficiales en PDF.
            </p>
          </div>

          <div className="rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-xs">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#75cff7] text-[#102d54]">
                <FileText size={22} />
              </span>
              <div>
                <p className="font-display text-sm font-black text-white">
                  Cuadernillo Institucional Completo
                </p>
                <p className="text-xs text-[#bfe8ff]">
                  Oferta Educativa 2027 · PDF ({INSTITUTIONAL_BROCHURE.pdfSizeLabel})
                </p>
              </div>
            </div>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <a
                href={INSTITUTIONAL_BROCHURE.pdfUrl}
                download={INSTITUTIONAL_BROCHURE.pdfFilename}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 font-display text-xs font-black text-[#102d54] shadow-xs transition hover:bg-[#edf7fd]"
              >
                <Download size={15} />
                Descargar PDF ({INSTITUTIONAL_BROCHURE.pdfSizeLabel})
              </a>
              <a
                href={INSTITUTIONAL_BROCHURE.pdfUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/35 px-3.5 py-2.5 font-display text-xs font-bold text-white transition hover:bg-white/15"
              >
                <ExternalLink size={14} />
                Abrir online
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Pestañas: Carreras y Planes vs. Sobre el IES N.° 11 */}
      <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl border border-[#bfe8ff] bg-white p-1.5 shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveTab("careers")}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 font-display text-xs font-extrabold transition sm:text-sm ${
              activeTab === "careers"
                ? "bg-[#102d54] text-white shadow-xs"
                : "text-[#526064] hover:bg-[#f0f7fc] hover:text-[#102d54]"
            }`}
          >
            <BookOpen size={16} />
            13 Carreras y Planes de Estudio
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("institution")}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 font-display text-xs font-extrabold transition sm:text-sm ${
              activeTab === "institution"
                ? "bg-[#102d54] text-white shadow-xs"
                : "text-[#526064] hover:bg-[#f0f7fc] hover:text-[#102d54]"
            }`}
          >
            <Building2 size={16} />
            Sobre el IES N.° 11 y Contacto
          </button>
        </div>

        {onStartTestClick && (
          <button
            type="button"
            onClick={onStartTestClick}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#edf7fd] px-4 py-2 text-xs font-extrabold text-[#155f98] transition hover:bg-[#dff0fc] sm:text-sm"
          >
            <Sparkles size={15} />
            ¿No sabés cuál elegir? Hacé el test en 3 min
          </button>
        )}
      </div>

      {activeTab === "careers" ? (
        <>
          {/* Filtros por las 6 Áreas Oficiales */}
          <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Filtrar por área oficial">
            <button
              type="button"
              onClick={() => setSelectedArea("ALL")}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                selectedArea === "ALL"
                  ? "border-[#102d54] bg-[#102d54] text-white shadow-2xs"
                  : "border-[#cfe8f8] bg-white text-[#405f73] hover:border-[#1976b7]"
              }`}
            >
              Todas las áreas ({areaCounts.ALL})
            </button>
            {OFFICIAL_AREA_KEYS.map((area) => {
              const meta = AREA_META[area];
              const isSelected = selectedArea === area;
              return (
                <button
                  key={area}
                  type="button"
                  onClick={() => setSelectedArea(area)}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                    isSelected
                      ? "text-white shadow-2xs"
                      : "border-[#cfe8f8] bg-white text-[#405f73] hover:border-[#1976b7]"
                  }`}
                  style={
                    isSelected
                      ? { backgroundColor: meta.color, borderColor: meta.color }
                      : undefined
                  }
                >
                  <span>{meta.icon}</span>
                  <span>{area}</span>
                  <span className="opacity-85">({areaCounts[area]})</span>
                </button>
              );
            })}
          </div>

          {/* Grilla de las 13 Tecnicaturas */}
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredPrograms.map((prog) => {
              const meta = getAreaMeta(prog.area);
              const totalSubjects =
                prog.curriculum.year1.length +
                prog.curriculum.year2.length +
                prog.curriculum.year3.length;

              return (
                <article
                  key={prog.id}
                  className="flex flex-col justify-between rounded-[1.75rem] border border-white bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-extrabold"
                        style={{ backgroundColor: meta.soft, color: meta.color }}
                      >
                        <span>{meta.icon}</span>
                        {prog.area}
                      </span>
                      <span className="rounded-lg bg-[#f2f6f9] px-2 py-0.5 text-[11px] font-bold text-[#526064]">
                        3 años
                      </span>
                    </div>

                    <h3 className="mt-3.5 font-display text-xl font-black leading-snug text-[#102d54]">
                      {prog.name.replace(/^TS en /, "")}
                    </h3>
                    <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-[#1976b7]">
                      Tecnicatura Superior · Título Oficial
                    </p>

                    <p className="mt-3 line-clamp-4 text-xs leading-relaxed text-[#526064] sm:text-sm">
                      {prog.summary}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {prog.coreSubjects.slice(0, 2).map((subj) => (
                        <span
                          key={subj}
                          className="rounded-lg bg-[#edf7fd] px-2.5 py-1 text-[11px] font-bold text-[#155f98]"
                        >
                          {subj}
                        </span>
                      ))}
                      <span className="rounded-lg bg-[#f4f7f9] px-2.5 py-1 text-[11px] font-bold text-[#526064]">
                        {totalSubjects} materias (1.º a 3.º año)
                      </span>
                      {prog.curriculum.totalHoursLabel && (
                        <span className="rounded-lg bg-[#eaf7f2] px-2.5 py-1 text-[11px] font-bold text-[#0c6e50]">
                          {prog.curriculum.totalHoursLabel}
                        </span>
                      )}
                      {prog.resolution && (
                        <span className="rounded-lg bg-[#fff5e6] px-2.5 py-1 text-[11px] font-bold text-[#9a5708]">
                          {prog.resolution}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 space-y-2 border-t border-[#edf4f9] pt-4">
                    <button
                      type="button"
                      onClick={() => setModalProgram(prog)}
                      className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#edf7fd] px-3.5 py-2 font-display text-xs font-extrabold text-[#155f98] transition hover:bg-[#1976b7] hover:text-white"
                    >
                      <BookOpen size={15} />
                      Ver Plan de Estudios (1.º, 2.º y 3.º Año)
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={prog.pdfUrl}
                        download={prog.pdfFilename}
                        className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[#d2e5f5] bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-[#102d54] transition hover:border-[#1976b7] hover:bg-[#f8fcff]"
                      >
                        <Download size={13} />
                        Descargar PDF
                      </a>
                      <a
                        href={prog.pdfUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[#d2e5f5] bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-[#155f98] transition hover:border-[#1976b7] hover:bg-[#f8fcff]"
                      >
                        <ExternalLink size={13} />
                        Abrir PDF ({prog.pdfSizeLabel})
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      ) : (
        /* Pestaña Institucional: Presentación oficial, Reseña Histórica, Misión, Visión, Valores, Equipo de Gestión y Contacto */
        <div className="mt-6 space-y-6">
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-[1.85rem] border border-white bg-white p-6 shadow-sm sm:p-7">
              <span className="inline-flex items-center gap-2 rounded-xl bg-[#102d54] px-3 py-1 text-xs font-black uppercase tracking-wider text-white">
                <GraduationCap size={15} /> {INSTITUTIONAL_BROCHURE.motto}
              </span>
              <h3 className="mt-3 font-display text-lg font-black text-[#102d54]">
                {INSTITUTIONAL_BROCHURE.headline}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#405f73]">
                {INSTITUTIONAL_BROCHURE.identity}
              </p>
            </div>

            <div className="rounded-[1.85rem] border border-white bg-white p-6 shadow-sm sm:p-7">
              <span className="inline-flex items-center gap-2 rounded-xl bg-[#edf7fd] px-3 py-1 text-xs font-black uppercase tracking-wider text-[#155f98]">
                <Building2 size={15} /> Nuestra Historia e Identidad
              </span>
              <p className="mt-3 text-sm leading-relaxed text-[#405f73]">
                {INSTITUTIONAL_BROCHURE.history}
              </p>
              <p className="mt-3 text-xs font-semibold text-[#5d7487]">
                {INSTITUTIONAL_BROCHURE.foundationResolution} · {INSTITUTIONAL_BROCHURE.dependency}.
              </p>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-[1.85rem] border border-white bg-white p-6 shadow-sm sm:p-7">
              <span className="inline-flex items-center gap-2 rounded-xl bg-[#edf7fd] px-3 py-1 text-xs font-black uppercase tracking-wider text-[#155f98]">
                <Award size={15} /> Nuestra Misión
              </span>
              <p className="mt-3 text-sm leading-relaxed text-[#405f73]">
                {INSTITUTIONAL_BROCHURE.mission}
              </p>
            </div>

            <div className="rounded-[1.85rem] border border-white bg-white p-6 shadow-sm sm:p-7">
              <span className="inline-flex items-center gap-2 rounded-xl bg-[#dff7ef] px-3 py-1 text-xs font-black uppercase tracking-wider text-[#08714d]">
                <Sparkles size={15} /> Nuestra Visión
              </span>
              <p className="mt-3 text-sm leading-relaxed text-[#405f73]">
                {INSTITUTIONAL_BROCHURE.vision}
              </p>
              <p className="mt-3 text-xs font-semibold text-[#687577]">
                Sede central: {INSTITUTIONAL_BROCHURE.address} · Línea directa: <Phone size={12} className="inline" /> {INSTITUTIONAL_BROCHURE.phone}.
              </p>
            </div>
          </div>

          <div className="rounded-[1.6rem] border border-[#cfe8f8] bg-[#f4fbff] px-5 py-4 text-xs leading-relaxed text-[#385366] sm:text-sm">
            <strong className="text-[#102d54]">Información para futuros estudiantes:</strong>{" "}
            {INSTITUTIONAL_BROCHURE.studentInfo}
          </div>

          <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
            {/* Valores Institucionales */}
            <div className="rounded-[1.85rem] border border-white bg-white p-6 shadow-sm sm:p-7">
              <div className="mb-4 flex items-center gap-2.5">
                <HeartHandshake className="text-[#1976b7]" size={20} />
                <h3 className="font-display text-lg font-black text-[#102d54]">
                  Nuestros Valores Institucionales
                </h3>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {INSTITUTIONAL_BROCHURE.values.map((val) => (
                  <div
                    key={val.name}
                    className="rounded-2xl border border-[#e3f0f8] bg-[#f8fcff] p-4"
                  >
                    <p className="font-display text-sm font-extrabold text-[#102d54]">
                      {val.name}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#526064]">
                      {val.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Equipo de Gestión Vigente */}
            <div className="rounded-[1.85rem] border border-white bg-white p-6 shadow-sm sm:p-7">
              <div className="mb-4 flex items-center gap-2.5">
                <Users className="text-[#1976b7]" size={20} />
                <h3 className="font-display text-lg font-black text-[#102d54]">
                  Equipo de Gestión · IES N.° 11
                </h3>
              </div>
              <ul className="space-y-2.5">
                {INSTITUTIONAL_BROCHURE.managementTeam.map((member) => (
                  <li
                    key={member.role}
                    className="flex flex-col rounded-2xl border border-[#e3f0f8] bg-[#f8fcff] px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#1976b7]">
                      {member.role}
                    </span>
                    <span className="font-display text-sm font-black text-[#102d54]">
                      {member.name}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <InstitutionalContactBanner />
        </div>
      )}

      <ProgramDetailModal program={modalProgram} onClose={() => setModalProgram(null)} />
    </section>
  );
}
