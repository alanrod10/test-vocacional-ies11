import React, { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ACTIVE_PROGRAMS,
  AREA_META,
  INSTITUTIONAL_BROCHURE,
  INSTITUTIONAL_INFO,
  OFFICIAL_AREA_KEYS,
  TURNOS_CURSADO,
  filterProgramsByAreaAndTurno,
  type AreaKey,
  type ProgramCurriculum,
  type ProgramProfile,
  type TurnoCursado,
} from "@shared/vocational";
import { getAreaVisuals } from "@/lib/areaVisuals";
import { PreinscripcionNexoCard } from "@/components/PreinscripcionNexoCard";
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
  Instagram,
  MapPin,
  Moon,
  Phone,
  RotateCcw,
  Sparkles,
  Sun,
  Sunset,
  Users,
  X,
} from "lucide-react";

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

const TURNO_CONFIG: Record<
  TurnoCursado,
  {
    Icon: typeof Sun;
    badgeClass: string;
    activeFilterClass: string;
  }
> = {
  Mañana: {
    Icon: Sun,
    badgeClass:
      "border-amber-200/90 bg-amber-50 text-amber-900 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-200",
    activeFilterClass:
      "border-amber-600 bg-amber-600 text-white shadow-xs dark:border-amber-400 dark:bg-amber-500 dark:text-slate-950",
  },
  Tarde: {
    Icon: Sunset,
    badgeClass:
      "border-sky-200/90 bg-sky-50 text-sky-900 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-200",
    activeFilterClass:
      "border-[#0284c7] bg-[#0284c7] text-white shadow-xs dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950",
  },
  Noche: {
    Icon: Moon,
    badgeClass:
      "border-indigo-200/90 bg-indigo-50 text-indigo-900 dark:border-indigo-400/35 dark:bg-indigo-500/20 dark:text-indigo-200",
    activeFilterClass:
      "border-indigo-700 bg-indigo-700 text-white shadow-xs dark:border-indigo-400 dark:bg-indigo-500 dark:text-white",
  },
};

export function TurnoBadge({
  turno,
  variant = "default",
  size = "sm",
}: {
  turno: TurnoCursado;
  variant?: "default" | "onDark";
  size?: "xs" | "sm";
}) {
  const { Icon, badgeClass } = TURNO_CONFIG[turno];
  const colorClasses =
    variant === "onDark"
      ? "border-white/25 bg-white/15 text-sky-100"
      : badgeClass;
  const sizeClasses =
    size === "xs"
      ? "px-2 py-0.5 text-[11px] gap-1"
      : "px-2.5 py-1 text-xs gap-1.5";

  return (
    <span
      className={`inline-flex items-center rounded-lg border font-bold print:border-slate-300 print:bg-slate-100 print:text-slate-900 ${colorClasses} ${sizeClasses}`}
    >
      <Icon size={size === "xs" ? 11 : 13} aria-hidden="true" />
      Turno {turno}
    </span>
  );
}

export function CurriculumTabs({
  curriculum,
  accentColor = "#1D4ED8",
}: {
  curriculum: ProgramCurriculum;
  accentColor?: string;
}) {
  const [activeYear, setActiveYear] = useState<"year1" | "year2" | "year3">("year1");
  const prefersReducedMotion = useReducedMotion();

  const years = [
    { key: "year1" as const, label: "1.° año", items: curriculum.year1 },
    { key: "year2" as const, label: "2.° año", items: curriculum.year2 },
    { key: "year3" as const, label: "3.° año", items: curriculum.year3 },
  ];

  const currentItems = curriculum[activeYear] ?? [];
  const totalSubjects =
    (curriculum.year1?.length ?? 0) +
    (curriculum.year2?.length ?? 0) +
    (curriculum.year3?.length ?? 0);

  return (
    <div className="ies-surface-subtle rounded-2xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div>
          <p className="font-display text-sm font-extrabold text-[#0B1B3A] dark:text-slate-100">
            Estructura curricular oficial ({totalSubjects} espacios curriculares)
          </p>
          {curriculum.totalHoursLabel && (
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Carga horaria oficial: {curriculum.totalHoursLabel}
            </p>
          )}
        </div>
        <div className="inline-flex rounded-xl border border-slate-200/90 bg-white p-1 shadow-2xs dark:border-slate-700/70 dark:bg-[#0D172B]">
          {years.map((yr) => {
            const isSelected = activeYear === yr.key;
            return (
              <button
                key={yr.key}
                type="button"
                onClick={() => setActiveYear(yr.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition-all duration-150 ${
                  isSelected
                    ? "text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-[#0B1B3A] dark:text-slate-300 dark:hover:bg-[#152544] dark:hover:text-white"
                }`}
                style={isSelected ? { backgroundColor: accentColor } : undefined}
              >
                {yr.label} ({yr.items.length})
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.ol
          key={activeYear}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: EASE_OUT_EXPO }}
          className="mt-2 grid gap-2 sm:grid-cols-2"
        >
          {currentItems.map((subject, idx) => (
            <li
              key={`${activeYear}-${subject}-${idx}`}
              className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-xs font-bold leading-snug text-[#0F172A] shadow-2xs dark:border-slate-700/60 dark:bg-[#0D172B] dark:text-slate-200"
            >
              <span
                className="mt-0.5 inline-grid h-5 w-5 shrink-0 place-items-center rounded-md text-[10px] font-black text-white shadow-2xs"
                style={{ backgroundColor: accentColor }}
              >
                {idx + 1}
              </span>
              <span>{subject}</span>
            </li>
          ))}
        </motion.ol>
      </AnimatePresence>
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
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {program && (
        <motion.div
          key="program-modal-backdrop"
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040914]/70 p-3 backdrop-blur-md sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`Plan de estudios de Tecnicatura Superior en ${program.name.replace(/^TS en /, "")}`}
          onClick={onClose}
        >
          {(() => {
            const visuals = getAreaVisuals(program.area);
            return (
              <motion.div
                key={program.id}
                initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.97, y: 8 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: EASE_OUT_EXPO }}
                className="ies-card relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[2rem] p-6 shadow-2xl sm:p-8"
                onClick={(e) => e.stopPropagation()}
              >
                <div
                  className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${visuals.barGradient}`}
                />
                <div className="flex items-start justify-between gap-4 pt-1">
                  <div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${visuals.badgeClass}`}
                    >
                      <span>{visuals.icon}</span>
                      {program.area}
                    </span>
                    <h3 className="mt-2.5 font-display text-2xl font-black leading-tight text-[#0B1B3A] dark:text-slate-100 sm:text-3xl">
                      {program.name.replace(/^TS en /, "")}
                    </h3>
                    <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-sky-400">
                      Tecnicatura Superior · Título oficial
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
                      <TurnoBadge turno={program.turno} />
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#EAF2FF] px-2.5 py-1 text-[#1D4ED8] dark:bg-sky-500/15 dark:text-sky-300">
                        <Clock size={13} /> {program.duration}
                      </span>
                      {program.curriculum.totalHoursLabel && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700 dark:bg-[#152544] dark:text-slate-300">
                          {program.curriculum.totalHoursLabel}
                        </span>
                      )}
                      {program.resolution && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700 dark:bg-[#152544] dark:text-slate-300">
                          {program.resolution}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Cerrar detalle de la carrera"
                    className="inline-grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200/90 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-[#0B1B3A] dark:border-slate-700/70 dark:bg-[#152544] dark:text-slate-300 dark:hover:bg-[#1c3259] dark:hover:text-white"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="mt-5 space-y-2.5">
                  {program.motto && (
                    <p className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF2FF] px-3 py-1 text-xs font-extrabold italic text-[#1D4ED8] dark:bg-sky-500/15 dark:text-sky-300">
                      «{program.motto}»
                    </p>
                  )}
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {program.professionalProfile}
                  </p>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="ies-surface-subtle rounded-2xl p-4">
                    <p className="mb-2 text-xs font-black uppercase tracking-wider text-[#1D4ED8] dark:text-sky-400">
                      Alcances y tareas profesionales
                    </p>
                    <ul className="space-y-2">
                      {program.tasks.map((task) => (
                        <li
                          key={task}
                          className="flex gap-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300"
                        >
                          <Check
                            size={14}
                            className="mt-0.5 shrink-0 text-[#0e8a7d] dark:text-teal-400"
                            strokeWidth={3}
                          />
                          <span>{task}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="ies-surface-subtle rounded-2xl p-4">
                    <p className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#1D4ED8] dark:text-sky-400">
                      <MapPin size={14} /> Salida laboral en Jujuy y la región
                    </p>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {program.occupationalField}
                    </p>
                    <p className="mt-3 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {program.graduateRole}
                    </p>
                  </div>
                </div>

                <div className="mt-5">
                  <CurriculumTabs curriculum={program.curriculum} accentColor={visuals.color} />
                </div>

                <div className="mt-6 flex flex-col gap-3 border-t border-slate-200/80 pt-5 dark:border-slate-700/60 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap gap-2.5">
                    <a
                      href={program.pdfUrl}
                      download={program.pdfFilename}
                      className="ies-btn-primary inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 font-display text-xs font-extrabold sm:text-sm"
                    >
                      <Download size={16} />
                      Descargar PDF ({program.pdfSizeLabel})
                    </a>
                    <a
                      href={program.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200/90 bg-white px-4 py-2.5 font-display text-xs font-extrabold text-[#1D4ED8] transition hover:border-[#1D4ED8]/40 hover:bg-[#EAF2FF] dark:border-slate-700/70 dark:bg-[#152544] dark:text-sky-300 dark:hover:border-sky-400/50 dark:hover:bg-[#1c3259] sm:text-sm"
                    >
                      <ExternalLink size={16} />
                      Abrir PDF
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-100 hover:text-[#0B1B3A] dark:text-slate-300 dark:hover:bg-[#152544] dark:hover:text-white"
                  >
                    Cerrar
                  </button>
                </div>
              </motion.div>
            );
          })()}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export { PreinscripcionNexoCard };

export function InstitutionalContactBanner({
  preinscripcionId,
}: {
  preinscripcionId?: string;
} = {}) {
  return (
    <div className="space-y-5">
      <PreinscripcionNexoCard id={preinscripcionId} />

      <div className="ies-hero-panel relative overflow-hidden rounded-[1.85rem] p-6 text-white sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-sky-400/15 blur-2xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
          <div className="min-w-0 flex-1">
            <p className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-sky-200">
              <Building2 size={13} aria-hidden="true" /> IES N.° 11 · San Salvador de Jujuy
            </p>
            <h3 className="mt-2 font-display text-xl font-black leading-snug sm:text-2xl">
              Canales oficiales de consulta
            </h3>
            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-sky-100/90 sm:text-sm">
              Ante cualquier consulta sobre las carreras, la preinscripción online en Nexo o la
              confirmación presencial en sede, comunicate con el{" "}
              <strong>Instituto de Educación Superior N.° 11</strong> (
              <a
                href={INSTITUTIONAL_INFO.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Abrir ubicación del IES N.° 11 en Google Maps"
                className="underline decoration-sky-300/60 underline-offset-2 transition-colors hover:text-white hover:decoration-white"
              >
                {INSTITUTIONAL_INFO.direccion}
              </a>
              ) a través de nuestros canales oficiales.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2.5">
            <a
              href={INSTITUTIONAL_INFO.telefonoUrl}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0ea5e9] px-4 py-2.5 font-display text-xs font-black text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_8px_20px_-6px_rgba(2,132,199,0.55)] transition hover:-translate-y-0.5 hover:brightness-105 active:scale-[0.985] sm:text-sm"
            >
              <Phone size={16} />
              Tel. {INSTITUTIONAL_INFO.telefono}
            </a>
            <a
              href={INSTITUTIONAL_INFO.facebook.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 font-display text-xs font-black text-[#0F2B5B] shadow-[0_8px_20px_-6px_rgba(0,0,0,0.3)] transition hover:-translate-y-0.5 hover:bg-sky-50 active:scale-[0.985] sm:text-sm"
            >
              <ExternalLink size={16} />
              Facebook oficial
            </a>
            <a
              href={INSTITUTIONAL_INFO.instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 font-display text-xs font-black text-white transition hover:-translate-y-0.5 hover:bg-white/20 active:scale-[0.985] sm:text-sm"
            >
              <Instagram size={16} />
              Instagram {INSTITUTIONAL_INFO.instagram.handle}
            </a>
          </div>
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
  const [selectedTurno, setSelectedTurno] = useState<TurnoCursado | "ALL">("ALL");
  const [modalProgram, setModalProgram] = useState<ProgramProfile | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const areaCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: ACTIVE_PROGRAMS.length };
    OFFICIAL_AREA_KEYS.forEach((area) => {
      counts[area] = ACTIVE_PROGRAMS.filter((p) => p.area === area).length;
    });
    return counts;
  }, []);

  const turnoCounts = useMemo(() => {
    const base = selectedArea === "ALL" ? ACTIVE_PROGRAMS : ACTIVE_PROGRAMS.filter((p) => p.area === selectedArea);
    const counts: Record<TurnoCursado | "ALL", number> = {
      ALL: base.length,
      Mañana: 0,
      Tarde: 0,
      Noche: 0,
    };
    base.forEach((p) => {
      counts[p.turno] += 1;
    });
    return counts;
  }, [selectedArea]);

  const filteredPrograms = useMemo(
    () => filterProgramsByAreaAndTurno(ACTIVE_PROGRAMS, selectedArea, selectedTurno),
    [selectedArea, selectedTurno]
  );

  return (
    <section
      id="oferta-2027"
      aria-labelledby="oferta-2027-heading"
      className="mt-14 scroll-mt-24 border-t border-slate-200/80 pt-12 dark:border-slate-800/80"
    >
      {/* Tarjeta Destacada del Folleto Institucional 2027 */}
      <div className="ies-hero-panel relative overflow-hidden rounded-[2rem] p-6 text-white sm:p-9">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-sky-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-blue-500/15 blur-3xl" />
        <div className="relative grid gap-6 lg:grid-cols-[1.35fr_0.85fr] lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-black uppercase tracking-[0.15em] text-sky-200">
                <GraduationCap size={15} /> Oferta Educativa 2027
              </span>
              <span className="inline-flex items-center rounded-full border border-sky-300/25 bg-sky-400/20 px-3 py-1 text-xs font-extrabold text-white">
                «{INSTITUTIONAL_BROCHURE.motto}»
              </span>
            </div>
            <h2
              id="oferta-2027-heading"
              className="mt-3 font-display text-3xl font-black tracking-[-0.04em] sm:text-4xl"
            >
              13 Tecnicaturas Superiores Oficiales
            </h2>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-sky-100/90 sm:text-base">
              Carreras públicas de <strong>3 años con título oficial</strong> y gestión estatal en
              San Salvador de Jujuy. Explorá los planes de estudio completos año por año y descargá
              los folletos oficiales en PDF.
            </p>
          </div>

          <div className="rounded-2xl border border-white/18 bg-white/10 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-md">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sky-300 text-[#0B1B3A] shadow-xs">
                <FileText size={22} />
              </span>
              <div>
                <p className="font-display text-sm font-black text-white">
                  Cuadernillo institucional completo
                </p>
                <p className="text-xs text-sky-200">
                  Oferta Educativa 2027 · PDF ({INSTITUTIONAL_BROCHURE.pdfSizeLabel})
                </p>
              </div>
            </div>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <a
                href={INSTITUTIONAL_BROCHURE.pdfUrl}
                download={INSTITUTIONAL_BROCHURE.pdfFilename}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 font-display text-xs font-black text-[#0F2B5B] shadow-xs transition hover:bg-sky-50 active:scale-[0.985]"
              >
                <Download size={15} />
                Descargar PDF ({INSTITUTIONAL_BROCHURE.pdfSizeLabel})
              </a>
              <a
                href={INSTITUTIONAL_BROCHURE.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/30 bg-white/5 px-3.5 py-2.5 font-display text-xs font-bold text-white transition hover:bg-white/15 active:scale-[0.985]"
              >
                <ExternalLink size={14} />
                Abrir PDF
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Pestañas: Carreras y Planes vs. Sobre el IES N.° 11 */}
      <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
        <div className="ies-card inline-flex rounded-2xl p-1.5">
          <button
            type="button"
            onClick={() => setActiveTab("careers")}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 font-display text-xs font-extrabold transition-all duration-150 sm:text-sm ${
              activeTab === "careers"
                ? "bg-[#0F2B5B] text-white shadow-xs dark:bg-[#2563EB]"
                : "text-slate-600 hover:bg-slate-100 hover:text-[#0B1B3A] dark:text-slate-300 dark:hover:bg-[#152544] dark:hover:text-white"
            }`}
          >
            <BookOpen size={16} />
            13 carreras y planes de estudio
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("institution")}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 font-display text-xs font-extrabold transition-all duration-150 sm:text-sm ${
              activeTab === "institution"
                ? "bg-[#0F2B5B] text-white shadow-xs dark:bg-[#2563EB]"
                : "text-slate-600 hover:bg-slate-100 hover:text-[#0B1B3A] dark:text-slate-300 dark:hover:bg-[#152544] dark:hover:text-white"
            }`}
          >
            <Building2 size={16} />
            Sobre el IES N.° 11 y contacto
          </button>
        </div>

        {onStartTestClick && (
          <button
            type="button"
            onClick={onStartTestClick}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#1D4ED8]/20 bg-[#EAF2FF] px-4 py-2 text-xs font-extrabold text-[#1D4ED8] transition hover:bg-[#dceaff] dark:border-sky-400/25 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25 sm:text-sm"
          >
            <Sparkles size={15} />
            ¿No sabés cuál elegir? Hacé el test en 3 minutos
          </button>
        )}
      </div>

      {activeTab === "careers" ? (
        <>
          {/* Filtros por las 6 Áreas Oficiales */}
          <div
            className="mt-5 flex flex-wrap gap-2"
            role="group"
            aria-label="Filtrar por área oficial"
          >
            <button
              type="button"
              onClick={() => setSelectedArea("ALL")}
              aria-pressed={selectedArea === "ALL"}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition-all duration-150 ${
                selectedArea === "ALL"
                  ? "border-[#0F2B5B] bg-[#0F2B5B] text-white shadow-xs dark:border-sky-400 dark:bg-[#2563EB]"
                  : "border-slate-200/90 bg-white text-slate-600 hover:border-[#1D4ED8]/45 hover:text-[#0B1B3A] dark:border-slate-700/70 dark:bg-[#0D172B] dark:text-slate-300 dark:hover:border-sky-400/50 dark:hover:text-white"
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
                  aria-pressed={isSelected}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition-all duration-150 ${
                    isSelected
                      ? "text-white shadow-xs"
                      : "border-slate-200/90 bg-white text-slate-600 hover:border-[#1D4ED8]/45 hover:text-[#0B1B3A] dark:border-slate-700/70 dark:bg-[#0D172B] dark:text-slate-300 dark:hover:border-sky-400/50 dark:hover:text-white"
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

          {/* Filtro rápido por Turno de Cursado */}
          <div
            className="mt-3 flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filtrar por turno de cursado"
          >
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <Clock size={13} aria-hidden="true" />
              Turno:
            </span>
            <button
              type="button"
              onClick={() => setSelectedTurno("ALL")}
              aria-pressed={selectedTurno === "ALL"}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold transition-all duration-150 ${
                selectedTurno === "ALL"
                  ? "border-[#0F2B5B] bg-[#0F2B5B] text-white shadow-xs dark:border-sky-400 dark:bg-[#2563EB]"
                  : "border-slate-200/90 bg-white text-slate-600 hover:border-[#1D4ED8]/45 hover:text-[#0B1B3A] dark:border-slate-700/70 dark:bg-[#0D172B] dark:text-slate-300 dark:hover:border-sky-400/50 dark:hover:text-white"
              }`}
            >
              Todos ({turnoCounts.ALL})
            </button>
            {TURNOS_CURSADO.map((turno) => {
              const { Icon, activeFilterClass } = TURNO_CONFIG[turno];
              const isSelected = selectedTurno === turno;
              return (
                <button
                  key={turno}
                  type="button"
                  onClick={() => setSelectedTurno(turno)}
                  aria-pressed={isSelected}
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold transition-all duration-150 ${
                    isSelected
                      ? activeFilterClass
                      : "border-slate-200/90 bg-white text-slate-600 hover:border-[#1D4ED8]/45 hover:text-[#0B1B3A] dark:border-slate-700/70 dark:bg-[#0D172B] dark:text-slate-300 dark:hover:border-sky-400/50 dark:hover:text-white"
                  }`}
                >
                  <Icon size={13} aria-hidden="true" />
                  <span>{turno}</span>
                  <span className="opacity-85">({turnoCounts[turno]})</span>
                </button>
              );
            })}
          </div>

          {/* Grilla de las 13 Tecnicaturas */}
          {filteredPrograms.length === 0 ? (
            <div className="ies-card mt-6 flex flex-col items-center justify-center rounded-[1.75rem] px-6 py-10 text-center">
              <p className="font-display text-base font-extrabold text-[#0B1B3A] dark:text-slate-100">
                No hay tecnicaturas en el turno {selectedTurno} dentro de esta área
              </p>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                Probá combinar otro turno o ver todas las áreas para explorar las 13 tecnicaturas de la Oferta 2027.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedArea("ALL");
                  setSelectedTurno("ALL");
                }}
                className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#0F2B5B] px-4 py-2 font-display text-xs font-extrabold text-white shadow-xs transition hover:bg-[#1D4ED8] dark:bg-[#2563EB] dark:hover:bg-sky-500"
              >
                <RotateCcw size={14} />
                Limpiar filtros
              </button>
            </div>
          ) : (
            <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredPrograms.map((prog, index) => {
                const visuals = getAreaVisuals(prog.area);
                const totalSubjects =
                  prog.curriculum.year1.length +
                  prog.curriculum.year2.length +
                  prog.curriculum.year3.length;

                return (
                  <motion.article
                    key={prog.id}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: prefersReducedMotion ? 0 : 0.28,
                      delay: prefersReducedMotion ? 0 : Math.min(index * 0.03, 0.24),
                      ease: EASE_OUT_EXPO,
                    }}
                    className="ies-card-interactive relative flex flex-col justify-between overflow-hidden rounded-[1.75rem] p-6"
                  >
                    <div
                      className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${visuals.barGradient}`}
                    />
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${visuals.badgeClass}`}
                        >
                          <span>{visuals.icon}</span>
                          {prog.area}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <TurnoBadge turno={prog.turno} size="xs" />
                          <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-[#152544] dark:text-slate-300">
                            3 años
                          </span>
                        </div>
                      </div>

                    <h3 className="mt-3.5 font-display text-xl font-black leading-snug text-[#0B1B3A] dark:text-slate-100">
                      {prog.name.replace(/^TS en /, "")}
                    </h3>
                    <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-sky-400">
                      Tecnicatura Superior · Título oficial
                    </p>

                    <p className="mt-3 line-clamp-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                      {prog.summary}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {prog.coreSubjects.slice(0, 2).map((subj) => (
                        <span
                          key={subj}
                          className="rounded-lg bg-[#EAF2FF] px-2.5 py-1 text-[11px] font-bold text-[#1D4ED8] dark:bg-sky-500/15 dark:text-sky-300"
                        >
                          {subj}
                        </span>
                      ))}
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:bg-[#152544] dark:text-slate-300">
                        {totalSubjects} materias (1.° a 3.° año)
                      </span>
                      {prog.curriculum.totalHoursLabel && (
                        <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                          {prog.curriculum.totalHoursLabel}
                        </span>
                      )}
                      {prog.resolution && (
                        <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                          {prog.resolution}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 space-y-2 border-t border-slate-200/75 pt-4 dark:border-slate-700/60">
                    <button
                      type="button"
                      onClick={() => setModalProgram(prog)}
                      className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#EAF2FF] px-3.5 py-2 font-display text-xs font-extrabold text-[#1D4ED8] transition hover:bg-[#1D4ED8] hover:text-white active:scale-[0.985] dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-[#2563EB] dark:hover:text-white"
                    >
                      <BookOpen size={15} />
                      Ver plan de estudios (1.°, 2.° y 3.° año)
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={prog.pdfUrl}
                        download={prog.pdfFilename}
                        className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-[#0B1B3A] transition hover:border-[#1D4ED8]/50 hover:bg-[#F2F7FF] dark:border-slate-700/70 dark:bg-[#152544] dark:text-slate-100 dark:hover:border-sky-400/50 dark:hover:bg-[#1c3259]"
                      >
                        <Download size={13} />
                        Descargar PDF
                      </a>
                      <a
                        href={prog.pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-[#1D4ED8] transition hover:border-[#1D4ED8]/50 hover:bg-[#F2F7FF] dark:border-slate-700/70 dark:bg-[#152544] dark:text-sky-300 dark:hover:border-sky-400/50 dark:hover:bg-[#1c3259]"
                      >
                        <ExternalLink size={13} />
                        Abrir PDF ({prog.pdfSizeLabel})
                      </a>
                    </div>
                  </div>
                </motion.article>
              );
            })}
            </div>
          )}
        </>
      ) : (
        /* Pestaña Institucional: Presentación oficial, Reseña Histórica, Misión, Visión, Valores, Equipo de Gestión y Contacto */
        <div className="mt-6 space-y-6">
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="ies-card rounded-[1.85rem] p-6 sm:p-7">
              <span className="inline-flex items-center gap-2 rounded-xl bg-[#0F2B5B] px-3 py-1 text-xs font-black uppercase tracking-wider text-white dark:bg-[#2563EB]">
                <GraduationCap size={15} /> «{INSTITUTIONAL_BROCHURE.motto}»
              </span>
              <h3 className="mt-3 font-display text-lg font-black text-[#0B1B3A] dark:text-slate-100">
                {INSTITUTIONAL_BROCHURE.headline}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {INSTITUTIONAL_BROCHURE.identity}
              </p>
            </div>

            <div className="ies-card rounded-[1.85rem] p-6 sm:p-7">
              <span className="inline-flex items-center gap-2 rounded-xl bg-[#EAF2FF] px-3 py-1 text-xs font-black uppercase tracking-wider text-[#1D4ED8] dark:bg-sky-500/15 dark:text-sky-300">
                <Building2 size={15} /> Nuestra historia e identidad
              </span>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {INSTITUTIONAL_BROCHURE.history}
              </p>
              <p className="mt-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                {INSTITUTIONAL_BROCHURE.foundationResolution} · {INSTITUTIONAL_BROCHURE.dependency}.
              </p>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="ies-card rounded-[1.85rem] p-6 sm:p-7">
              <span className="inline-flex items-center gap-2 rounded-xl bg-[#EAF2FF] px-3 py-1 text-xs font-black uppercase tracking-wider text-[#1D4ED8] dark:bg-sky-500/15 dark:text-sky-300">
                <Award size={15} /> Nuestra misión
              </span>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {INSTITUTIONAL_BROCHURE.mission}
              </p>
            </div>

            <div className="ies-card rounded-[1.85rem] p-6 sm:p-7">
              <span className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-1 text-xs font-black uppercase tracking-wider text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                <Sparkles size={15} /> Nuestra visión
              </span>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {INSTITUTIONAL_BROCHURE.vision}
              </p>
              <p className="mt-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                Sede central:{" "}
                <a
                  href={INSTITUTIONAL_INFO.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Abrir ubicación del IES N.° 11 en Google Maps"
                  className="underline-offset-2 transition-colors hover:text-[#1D4ED8] hover:underline dark:hover:text-sky-300"
                >
                  {INSTITUTIONAL_BROCHURE.address}
                </a>{" "}
                · Línea directa:{" "}
                <Phone size={12} className="inline" /> {INSTITUTIONAL_BROCHURE.phone}.
              </p>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
            {/* Valores Institucionales */}
            <div className="ies-card rounded-[1.85rem] p-6 sm:p-7">
              <div className="mb-4 flex items-center gap-2.5">
                <HeartHandshake className="text-[#1D4ED8] dark:text-sky-400" size={20} />
                <h3 className="font-display text-lg font-black text-[#0B1B3A] dark:text-slate-100">
                  Nuestros valores institucionales
                </h3>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {INSTITUTIONAL_BROCHURE.values.map((val) => (
                  <div key={val.name} className="ies-surface-subtle rounded-2xl p-4">
                    <p className="font-display text-sm font-extrabold text-[#0B1B3A] dark:text-slate-100">
                      {val.name}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {val.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Equipo de Gestión Vigente */}
            <div className="ies-card rounded-[1.85rem] p-6 sm:p-7">
              <div className="mb-4 flex items-center gap-2.5">
                <Users className="text-[#1D4ED8] dark:text-sky-400" size={20} />
                <h3 className="font-display text-lg font-black text-[#0B1B3A] dark:text-slate-100">
                  Equipo de gestión · IES N.° 11
                </h3>
              </div>
              <ul className="space-y-2.5">
                {INSTITUTIONAL_BROCHURE.managementTeam.map((member) => (
                  <li
                    key={member.role}
                    className="ies-surface-subtle flex flex-col rounded-2xl px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#1D4ED8] dark:text-sky-400">
                      {member.role}
                    </span>
                    <span className="font-display text-sm font-black text-[#0B1B3A] dark:text-slate-100">
                      {member.name}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      <div className="mt-8">
        <InstitutionalContactBanner preinscripcionId="preinscripcion-nexo-2027" />
      </div>

      <ProgramDetailModal program={modalProgram} onClose={() => setModalProgram(null)} />
    </section>
  );
}
