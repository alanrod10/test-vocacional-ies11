import {
  ALL_PROGRAMS,
  INSTITUTIONAL_BROCHURE,
  INSTITUTIONAL_INFO,
  INSTITUTION_INFO,
  PROGRAMS,
  QUESTIONS,
  VALID_OPTION_ID_SET,
  VALID_QUESTION_ID_SET,
  getAreaMeta,
  type ProgramProfile,
} from "@shared/vocational";
import { HISTORICAL_ARCHIVE } from "@shared/archive";
import { trpc } from "@/lib/trpc";
import { downloadVocationalReport } from "@/lib/reportPdf";
import { buildResultShareUrl } from "@/lib/resultShare";
import { downloadSocialCardPng } from "@/lib/socialCardDownload";
import { buildSocialCardSummary } from "@/lib/socialCardSummary";
import { buildTopAffinityComparison } from "@/lib/topAffinityComparison";
import { detectTies, getAffinityBand, hasWinnerTie } from "@/lib/affinityBands";
import { ANSWER_CONFIRMATION_MS, QUESTION_EXIT_MS, type AnswerTransitionState } from "@/lib/answerTransition";
import { resolveQuestionTransition } from "@/lib/questionFlow";
import { InstitutionalFooter } from "@/components/InstitutionalFooter";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  CurriculumTabs,
  InstitutionalContactBanner,
  OfertaEducativa2027Section,
  ProgramDetailModal,
  TurnoBadge,
} from "@/components/OfertaEducativa2027Section";
import { getAreaVisuals } from "@/lib/areaVisuals";
import { motion, AnimatePresence, useReducedMotion, type Variants } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Lightbulb,
  Loader2,
  MapPin,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import QRCode from "qrcode";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

type Sex = "Femenino" | "Masculino" | "Otro / Prefiero no decir";
type Stage = "register" | "test" | "result";
type ParticipantProfile = {
  firstName: string;
  lastName: string;
  age: string;
  sex: Sex | "";
  locality: string;
  educationStatus: string;
  dataConsent: boolean;
};

const SESSION_STORAGE_KEY = "ies11_vocational_v3_progress";

const sexOptions: Sex[] = ["Femenino", "Masculino", "Otro / Prefiero no decir"];
const localityOptions = [
  "San Salvador de Jujuy",
  "Palpalá",
  "Perico / Valles",
  "El Carmen",
  "San Pedro / Ledesma (Yungas)",
  "Quebrada",
  "Puna",
  "Otra localidad de Jujuy",
  "Otra provincia o país",
  "Prefiero no indicarla",
];
const educationOptions = [
  "Secundario: 4.° o 5.° año",
  "Secundario: último año",
  "Egresé del secundario",
  "Estudio o trabajo actualmente",
  "Otra situación educativa",
];

const emptyParticipantProfile: ParticipantProfile = {
  firstName: "",
  lastName: "",
  age: "",
  sex: "",
  locality: "",
  educationStatus: "",
  dataConsent: false,
};

type PersistedSessionState = {
  stage: "register" | "test";
  profile: ParticipantProfile;
  selections: Record<string, string>;
  displayQuestionIndex: number;
};

function loadPersistedSession(): PersistedSessionState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedSessionState>;
    if (!parsed || (parsed.stage !== "register" && parsed.stage !== "test")) return null;
    const validSelections: Record<string, string> = {};
    if (parsed.selections && typeof parsed.selections === "object") {
      Object.entries(parsed.selections).forEach(([k, v]) => {
        if (VALID_QUESTION_ID_SET.has(k) && typeof v === "string" && VALID_OPTION_ID_SET.has(v)) {
          validSelections[k] = v;
        }
      });
    }
    const safeIndex =
      typeof parsed.displayQuestionIndex === "number" &&
      parsed.displayQuestionIndex >= 0 &&
      parsed.displayQuestionIndex < QUESTIONS.length
        ? parsed.displayQuestionIndex
        : 0;

    return {
      stage: parsed.stage,
      profile: { ...emptyParticipantProfile, ...(parsed.profile ?? {}) },
      selections: validSelections,
      displayQuestionIndex: safeIndex,
    };
  } catch {
    return null;
  }
}

function clearPersistedSession() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage quota / private mode errors
  }
}

function splitName(name: string) {
  return name.replace(/^TS en /, "");
}

function estimateRemainingLabel(questionIndex: number, total: number): string {
  const remaining = Math.max(0, total - questionIndex);
  const seconds = remaining * 8;
  if (seconds <= 55) return "Menos de 1 min restante";
  const minutes = Math.ceil(seconds / 60);
  return `~${minutes} min restantes`;
}

export default function Home() {
  const sharedProgram =
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("resultado")
      : null;

  if (sharedProgram && ALL_PROGRAMS[sharedProgram]) {
    return <SharedResultLanding programName={sharedProgram} profile={ALL_PROGRAMS[sharedProgram]} />;
  }

  return <VocationalTestExperience />;
}

function VocationalTestExperience() {
  const initialSaved = useMemo(() => loadPersistedSession(), []);
  const registrationCardRef = useRef<HTMLDivElement>(null);

  const [stage, setStage] = useState<Stage>(initialSaved?.stage ?? "register");
  const [profile, setProfile] = useState<ParticipantProfile>(
    initialSaved?.profile ?? emptyParticipantProfile
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selections, setSelections] = useState<Record<string, string>>(
    initialSaved?.selections ?? {}
  );
  const [displayQuestionIndex, setDisplayQuestionIndex] = useState(
    initialSaved?.displayQuestionIndex ?? 0
  );
  const [result, setResult] = useState<{
    winner: { program: string; score: number; area: string };
    topThree: { program: string; score: number; area: string }[];
  } | null>(null);
  const [isAdvancing, setIsAdvancing] = useState(false);
  const [answerTransition, setAnswerTransition] = useState<AnswerTransitionState>("idle");
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [noSignalError, setNoSignalError] = useState(false);

  // Persistencia automática del avance en sessionStorage durante registro y cuestionario
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (stage === "result") {
      clearPersistedSession();
      return;
    }
    try {
      const payload: PersistedSessionState = {
        stage,
        profile,
        selections,
        displayQuestionIndex,
      };
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignorar errores de cuota de sessionStorage
    }
  }, [stage, profile, selections, displayQuestionIndex]);

  const submit = trpc.vocational.submit.useMutation({
    onSuccess: (data) => {
      clearPersistedSession();
      setResult({ winner: data.winner, topThree: data.topThree });
      setStage("result");
      setIsAdvancing(false);
      setAnswerTransition("idle");
      setSelectedAnswer(null);
      setNoSignalError(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
      toast.success("Tu resultado vocacional está listo.");
    },
    onError: (error) => {
      setIsAdvancing(false);
      setAnswerTransition("idle");
      setSelectedAnswer(null);
      const isNoSignal = error.data?.code === "BAD_REQUEST";
      setNoSignalError(isNoSignal);
      toast.error(
        isNoSignal
          ? "Elegí al menos una situación que te despierte interés para calcular tu afinidad."
          : error.data?.code === "FORBIDDEN"
          ? "El test no se encuentra disponible temporalmente."
          : "No pudimos guardar tu resultado. Revisá tu conexión e intentá de nuevo."
      );
    },
  });

  const currentQuestion = QUESTIONS[displayQuestionIndex];
  const displayName = [profile.firstName, profile.lastName].filter(Boolean).join(" ");
  const winnerProfile = result ? PROGRAMS[result.winner.program] : null;

  const validateProfile = () => {
    const next: Record<string, string> = {};
    if (profile.firstName.trim().length < 2) next.firstName = "Ingresá tu nombre (al menos 2 letras).";
    if (profile.lastName.trim().length < 2) next.lastName = "Ingresá tu apellido (al menos 2 letras).";
    const age = Number(profile.age);
    if (!Number.isInteger(age) || age < 13 || age > 99) next.age = "Ingresá una edad válida (de 13 a 99 años).";
    if (!profile.sex) next.sex = "Elegí una opción para continuar.";
    if (!profile.locality) next.locality = "Seleccioná tu localidad o «Prefiero no indicarla».";
    if (!profile.educationStatus) next.educationStatus = "Seleccioná tu situación educativa actual.";
    if (!profile.dataConsent) next.dataConsent = "Marcá la casilla de consentimiento para comenzar.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const startTest = () => {
    if (validateProfile()) {
      setStage("test");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const chooseAnswer = (optionIndex: number) => {
    if (isAdvancing || submit.isPending || !currentQuestion) return;
    const option = currentQuestion.options[optionIndex];
    if (!option) return;
    setNoSignalError(false);
    setSelectedAnswer(optionIndex);
    setAnswerTransition("selected");
    setIsAdvancing(true);
    const nextSelections = { ...selections, [currentQuestion.id]: option.id };
    const answeredCount = Object.keys(nextSelections).length;
    window.setTimeout(() => {
      setAnswerTransition("leaving");
      window.setTimeout(() => {
        setSelections(nextSelections);
        const transition = resolveQuestionTransition(displayQuestionIndex, answeredCount, QUESTIONS.length);
        if (transition.isComplete) {
          submit.mutate({
            age: Number(profile.age),
            sex: profile.sex as Sex,
            studyIntent: "Explorar la Oferta Educativa 2027 del IES N.° 11",
            locality: profile.locality,
            educationStatus: profile.educationStatus,
            dataConsent: profile.dataConsent,
            selections: nextSelections,
          });
        } else {
          setDisplayQuestionIndex(transition.nextQuestionIndex);
          setSelectedAnswer(null);
          setAnswerTransition("idle");
          setIsAdvancing(false);
        }
      }, QUESTION_EXIT_MS);
    }, ANSWER_CONFIRMATION_MS);
  };

  const resetAnswersOnly = () => {
    setSelections({});
    setDisplayQuestionIndex(0);
    setSelectedAnswer(null);
    setAnswerTransition("idle");
    setIsAdvancing(false);
    setNoSignalError(false);
  };

  const resetTest = () => {
    clearPersistedSession();
    setStage("register");
    setProfile(emptyParticipantProfile);
    setErrors({});
    setSelections({});
    setDisplayQuestionIndex(0);
    setResult(null);
    setAnswerTransition("idle");
    setSelectedAnswer(null);
    setIsAdvancing(false);
    setNoSignalError(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollToOferta = () => {
    if (stage !== "register") {
      setStage("register");
      window.setTimeout(() => {
        document.getElementById("oferta-2027")?.scrollIntoView({ behavior: "smooth" });
      }, 80);
      return;
    }
    document.getElementById("oferta-2027")?.scrollIntoView({ behavior: "smooth" });
  };

  const scrollToPreinscripcion = () => {
    if (stage !== "register") {
      setStage("register");
      window.setTimeout(() => {
        document.getElementById("preinscripcion-nexo-2027")?.scrollIntoView({ behavior: "smooth" });
      }, 80);
      return;
    }
    document.getElementById("preinscripcion-nexo-2027")?.scrollIntoView({ behavior: "smooth" });
  };

  const scrollToRegistration = () => {
    registrationCardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <div className="ies-canvas flex min-h-screen flex-col overflow-x-hidden text-[#0B1B3A] dark:text-slate-100">
      <Header
        onTestClick={resetTest}
        onExploreOferta={scrollToOferta}
        showExploreButton={!HISTORICAL_ARCHIVE.enabled}
      />
      <main className="relative mx-auto w-full max-w-7xl flex-1 px-4 pb-14 pt-6 sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute -left-32 top-12 h-80 w-80 rounded-full bg-[#38bdf8]/15 blur-3xl dark:bg-[#2563eb]/15" />
        <div className="pointer-events-none absolute -right-24 top-72 h-80 w-80 rounded-full bg-[#2563eb]/10 blur-3xl dark:bg-[#38bdf8]/10" />

        {HISTORICAL_ARCHIVE.enabled ? (
          <HistoricalLanding />
        ) : (
          <>
            {stage === "register" && (
              <>
                <div className="relative mx-auto max-w-6xl">
                  <Registration
                    profile={profile}
                    setProfile={setProfile}
                    errors={errors}
                    onStart={startTest}
                    onExploreOferta={scrollToOferta}
                    onViewPreinscripcion={scrollToPreinscripcion}
                    registrationCardRef={registrationCardRef}
                  />
                </div>
                <div className="relative mx-auto max-w-6xl">
                  <OfertaEducativa2027Section onStartTestClick={scrollToRegistration} />
                </div>
              </>
            )}

            {stage === "test" && currentQuestion && (
              <section className="relative mx-auto max-w-3xl">
                <QuestionStep
                  key={currentQuestion.id}
                  questionIndex={displayQuestionIndex}
                  question={currentQuestion}
                  transitionState={answerTransition}
                  selectedAnswer={selectedAnswer}
                  isSubmitting={submit.isPending}
                  noSignalError={noSignalError}
                  onResetAnswers={resetAnswersOnly}
                  onChoose={chooseAnswer}
                  onBack={() => {
                    if (answerTransition !== "idle" || submit.isPending) return;
                    setNoSignalError(false);
                    if (displayQuestionIndex === 0) setStage("register");
                    else {
                      const prevIndex = displayQuestionIndex - 1;
                      const prevQuestion = QUESTIONS[prevIndex];
                      setSelections((current) => {
                        const next = { ...current };
                        if (prevQuestion) delete next[prevQuestion.id];
                        return next;
                      });
                      setDisplayQuestionIndex(prevIndex);
                    }
                  }}
                />
              </section>
            )}

            {stage === "result" && result && winnerProfile && (
              <section className="relative mx-auto max-w-5xl">
                <ResultStep
                  name={displayName}
                  participant={{ age: Number(profile.age) }}
                  result={result}
                  profile={winnerProfile}
                  onReset={resetTest}
                />
              </section>
            )}
          </>
        )}
      </main>
      <InstitutionalFooter />
    </div>
  );
}

function HistoricalLanding() {
  const prefersReducedMotion = useReducedMotion();
  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto max-w-3xl py-8 sm:py-14"
    >
      <div className="ies-card overflow-hidden rounded-[2rem]">
        <div className="ies-hero-panel border-0 px-7 py-9 text-white sm:px-10">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-extrabold uppercase tracking-[0.12em] text-sky-200">
            <ShieldCheck size={14} /> Archivo institucional
          </p>
          <h1 className="mt-5 font-display text-4xl font-black tracking-[-0.05em] sm:text-5xl">
            Orientación Vocacional <span className="text-sky-300">IES N.° 11</span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-sky-100/90">
            Sistema institucional de orientación para ingresantes («De Jujuy al Mundo»). Esta instancia preserva las estadísticas acumuladas de la Oferta Educativa 2027 (13 Tecnicaturas Superiores).
          </p>
        </div>
        <div className="p-7 sm:p-10">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="ies-surface-subtle rounded-2xl p-4">
              <Award className="text-[#1D4ED8] dark:text-sky-400" size={22} />
              <p className="mt-3 font-display font-extrabold text-[#0B1B3A] dark:text-slate-100">13 Tecnicaturas</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Oferta Educativa 2027 en 6 áreas oficiales.</p>
            </div>
            <div className="ies-surface-subtle rounded-2xl p-4">
              <BarChart3 className="text-[#1D4ED8] dark:text-sky-400" size={22} />
              <p className="mt-3 font-display font-extrabold text-[#0B1B3A] dark:text-slate-100">Métricas activas</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Monitoreo institucional anónimo de intereses.</p>
            </div>
            <div className="ies-surface-subtle rounded-2xl p-4">
              <GraduationCap className="text-[#1D4ED8] dark:text-sky-400" size={22} />
              <p className="mt-3 font-display font-extrabold text-[#0B1B3A] dark:text-slate-100">Gestión estatal</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Carreras de 3 años con título oficial en Jujuy.</p>
            </div>
          </div>
          <a
            href="/admin"
            className="ies-btn-primary mt-7 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-4 font-display text-lg font-extrabold"
          >
            <BarChart3 size={20} /> Acceder al panel de estadísticas
          </a>
        </div>
      </div>
    </motion.div>
  );
}

function Header({
  onTestClick,
  onExploreOferta,
  showExploreButton,
}: {
  onTestClick: () => void;
  onExploreOferta: () => void;
  showExploreButton: boolean;
}) {
  return (
    <header className="ies-header sticky top-0 z-30">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
        <button
          onClick={onTestClick}
          className="group flex items-center gap-3 text-left"
          aria-label="Ir al inicio del test"
        >
          <img
            src="/logo-ies11-jujuy.jpg"
            alt="Logo institucional IES N.° 11 Jujuy"
            className="h-11 w-11 rounded-2xl border-2 border-[#38bdf8]/80 object-cover shadow-[0_4px_14px_rgba(15,43,91,0.18)] ring-2 ring-sky-400/15 transition-transform duration-200 group-hover:scale-105 dark:border-sky-400/70 dark:shadow-[0_4px_16px_rgba(0,0,0,0.45)] sm:h-12 sm:w-12"
          />
          <div className="leading-tight">
            <p className="text-[10px] font-black uppercase tracking-[0.15em] text-[#1D4ED8] dark:text-sky-400 sm:text-[11px]">
              Oferta Educativa 2027 · «De Jujuy al Mundo»
            </p>
            <p className="font-display text-base font-black tracking-tight text-[#0B1B3A] dark:text-slate-100 sm:text-lg">
              IES N.° 11 · Jujuy
            </p>
          </div>
        </button>
        <nav className="flex items-center gap-2 sm:gap-2.5">
          {showExploreButton && (
            <button
              type="button"
              onClick={onExploreOferta}
              className="hidden min-h-[40px] items-center gap-1.5 rounded-xl border border-[#1D4ED8]/15 bg-[#EAF2FF] px-3.5 py-2 text-xs font-extrabold text-[#1D4ED8] transition hover:bg-[#dceaff] dark:border-sky-400/20 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25 md:inline-flex"
            >
              <BookOpen size={15} />
              Carreras y planes 2027
            </button>
          )}
          <a
            href="/admin"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200/90 bg-white/90 px-3.5 py-2 text-xs font-extrabold text-[#0F2B5B] shadow-2xs transition hover:border-[#1D4ED8]/40 hover:bg-[#0F2B5B] hover:text-white dark:border-slate-700/70 dark:bg-[#101D36]/90 dark:text-slate-100 dark:hover:border-sky-400/50 dark:hover:bg-[#2563EB] dark:hover:text-white sm:px-4 sm:text-sm"
          >
            Acceso institucional
          </a>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}

function Registration({
  profile,
  setProfile,
  errors,
  onStart,
  onExploreOferta,
  onViewPreinscripcion,
  registrationCardRef,
}: {
  profile: ParticipantProfile;
  setProfile: React.Dispatch<React.SetStateAction<ParticipantProfile>>;
  errors: Record<string, string>;
  onStart: () => void;
  onExploreOferta: () => void;
  onViewPreinscripcion: () => void;
  registrationCardRef: React.RefObject<HTMLDivElement | null>;
}) {
  const prefersReducedMotion = useReducedMotion();
  const inputClass =
    "ies-input mt-1.5 min-h-[46px] w-full rounded-xl px-4 py-3 text-base font-medium outline-none";

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="grid gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:items-start"
    >
      <div className="pb-1">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1D4ED8]/20 bg-[#EAF2FF] px-3.5 py-1.5 text-xs font-black uppercase tracking-[0.13em] text-[#1D4ED8] shadow-2xs dark:border-sky-400/25 dark:bg-sky-500/15 dark:text-sky-300">
            <Sparkles size={14} className="text-[#1D4ED8] dark:text-sky-300" /> Oferta Educativa 2027
          </span>
          <span className="inline-flex items-center rounded-full bg-[#0F2B5B] px-3 py-1.5 text-xs font-extrabold tracking-wide text-sky-200 dark:border dark:border-sky-400/25 dark:bg-[#152544] dark:text-sky-300">
            «De Jujuy al Mundo»
          </span>
        </div>

        <h1 className="font-display text-4xl font-black leading-[0.98] tracking-[-0.045em] text-[#0B1B3A] dark:text-slate-100 sm:text-6xl">
          Tu futuro en el{" "}
          <span className="bg-gradient-to-r from-[#0F2B5B] via-[#1D4ED8] to-[#0284c7] bg-clip-text text-transparent dark:from-sky-300 dark:via-blue-400 dark:to-cyan-300">
            IES N.° 11
          </span>{" "}
          empieza hoy.
        </h1>

        <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
          Respondé <strong className="text-[#0B1B3A] dark:text-slate-100">{QUESTIONS.length} situaciones reales</strong> de la práctica profesional y descubrí cuáles de las{" "}
          <strong className="text-[#0B1B3A] dark:text-slate-100">13 Tecnicaturas Superiores</strong> del{" "}
          <strong className="text-[#0B1B3A] dark:text-slate-100">Instituto de Educación Superior N.° 11</strong> (3 años con título oficial · Gestión estatal) conectan mejor con vos.
        </p>

        {/* Aviso oficial destacado de Preinscripción 2027 (Plataforma Nexo + confirmación presencial) */}
        <div
          role="note"
          aria-label="Preinscripción 2027 en Plataforma Nexo y confirmación presencial"
          className="mt-5 flex max-w-xl items-start gap-3 rounded-2xl border border-[#1D4ED8]/20 bg-[#F2F7FF] px-4 py-3.5 shadow-2xs dark:border-sky-400/25 dark:bg-[#0F1E3A]"
        >
          <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#1D4ED8]/12 text-[#1D4ED8] dark:bg-sky-400/15 dark:text-sky-300">
            <Calendar size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-sm font-black leading-snug text-[#0B1B3A] dark:text-slate-100 sm:text-[15px]">
              {INSTITUTIONAL_INFO.preinscripcion.titulo} ·{" "}
              <span className="text-[#1D4ED8] dark:text-sky-300">
                {INSTITUTIONAL_INFO.preinscripcion.periodo}
              </span>{" "}
              (Plataforma {INSTITUTIONAL_INFO.preinscripcion.plataformaNombre})
            </p>
            <p className="mt-1 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-300">
              Confirmación presencial en el IES N.° 11:{" "}
              <strong className="font-extrabold text-[#0B1B3A] dark:text-slate-100">
                {INSTITUTIONAL_INFO.preinscripcion.paso2.fechas}
              </strong>{" "}
              ({INSTITUTIONAL_INFO.preinscripcion.paso2.horarioManana} y{" "}
              {INSTITUTIONAL_INFO.preinscripcion.paso2.horarioTarde}).
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <a
                href={INSTITUTIONAL_INFO.preinscripcion.plataformaUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Abrir Plataforma Nexo para realizar la preinscripción online"
                className="ies-btn-primary inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl px-3.5 py-1.5 font-display text-xs font-extrabold"
              >
                <ExternalLink size={13} aria-hidden="true" />
                <span>Ir a Plataforma Nexo</span>
              </a>
              <button
                type="button"
                onClick={onViewPreinscripcion}
                className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-[#1D4ED8]/25 bg-white px-3 py-1.5 font-display text-xs font-extrabold text-[#1D4ED8] transition hover:border-[#1D4ED8]/50 hover:bg-[#EAF2FF] dark:border-sky-400/30 dark:bg-[#152544] dark:text-sky-300 dark:hover:border-sky-400/55 dark:hover:bg-[#1c3259]"
              >
                <FileText size={13} aria-hidden="true" />
                <span>Ver pasos, requisitos y afiche</span>
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2.5 text-xs font-bold text-[#0F2B5B] dark:text-slate-200">
          <span className="ies-card inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2">
            <GraduationCap size={16} className="text-[#1D4ED8] dark:text-sky-400" />
            13 Tecnicaturas Superiores
          </span>
          <span className="ies-card inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2">
            <Award size={16} className="text-[#0e8a7d] dark:text-teal-400" />
            3 años con título oficial · Gestión estatal
          </span>
          <span className="ies-card inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2">
            <Clock size={16} className="text-[#1D4ED8] dark:text-sky-400" />
            26 situaciones reales · 3 a 4 minutos
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
          <span className="rounded-full border border-slate-200/90 bg-white/85 px-3 py-1.5 shadow-2xs dark:border-slate-700/70 dark:bg-[#0D172B]/90">
            Sin respuestas correctas ni incorrectas
          </span>
          <span className="rounded-full border border-slate-200/90 bg-white/85 px-3 py-1.5 shadow-2xs dark:border-slate-700/70 dark:bg-[#0D172B]/90">
            100 % anónimo y gratuito
          </span>
          <span className="rounded-full border border-slate-200/90 bg-white/85 px-3 py-1.5 shadow-2xs dark:border-slate-700/70 dark:bg-[#0D172B]/90">
            Informe PDF + planes de estudio oficiales
          </span>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onExploreOferta}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#1D4ED8]/30 bg-white px-5 py-3 font-display text-sm font-extrabold text-[#1D4ED8] shadow-xs transition hover:-translate-y-0.5 hover:border-[#1D4ED8] hover:bg-[#F2F7FF] active:scale-[0.985] dark:border-sky-400/35 dark:bg-[#101D36] dark:text-sky-300 dark:hover:border-sky-400/60 dark:hover:bg-[#152544]"
          >
            <BookOpen size={18} />
            Explorar carreras y planes de estudio 2027
          </button>
          <a
            href={INSTITUTIONAL_BROCHURE.pdfUrl}
            download={INSTITUTIONAL_BROCHURE.pdfFilename}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-200/90 bg-[#EAF2FF] px-4 py-3 font-display text-xs font-extrabold text-[#0F2B5B] transition hover:bg-[#dceaff] active:scale-[0.985] dark:border-slate-700/70 dark:bg-[#152544] dark:text-slate-100 dark:hover:bg-[#1c3259] sm:text-sm"
          >
            <Download size={16} />
            Cuadernillo 2027 (PDF · {INSTITUTIONAL_BROCHURE.pdfSizeLabel})
          </a>
        </div>

        <QrAccessCard />
      </div>

      <div
        ref={registrationCardRef}
        className="ies-card relative overflow-hidden rounded-[2rem] p-6 sm:p-8"
      >
        <div className="pointer-events-none absolute right-[-35px] top-[-36px] h-36 w-36 rounded-full bg-gradient-to-br from-sky-200/60 to-blue-200/40 blur-xl dark:from-blue-500/20 dark:to-sky-400/10" />
        <div className="relative">
          <div className="mb-6 flex items-center gap-3">
            <img
              src="/logo-ies11-jujuy.jpg"
              alt="IES N.° 11"
              className="h-11 w-11 rounded-xl border border-sky-300/60 object-cover shadow-xs"
            />
            <div>
              <p className="font-display text-xl font-extrabold text-[#0B1B3A] dark:text-slate-100">
                Ingresantes 2027 · IES N.° 11
              </p>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Completá tus datos para iniciar el test vocacional
              </p>
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <Field label="Nombre" error={errors.firstName}>
              <input
                className={`${inputClass} ${errors.firstName ? "!border-red-500 dark:!border-red-400" : ""}`}
                value={profile.firstName}
                onChange={(e) => setProfile((p) => ({ ...p, firstName: e.target.value }))}
                placeholder="Tu nombre"
                autoComplete="given-name"
              />
            </Field>
            <Field label="Apellido" error={errors.lastName}>
              <input
                className={`${inputClass} ${errors.lastName ? "!border-red-500 dark:!border-red-400" : ""}`}
                value={profile.lastName}
                onChange={(e) => setProfile((p) => ({ ...p, lastName: e.target.value }))}
                placeholder="Tu apellido"
                autoComplete="family-name"
              />
            </Field>
          </div>

          <Field label="Edad" error={errors.age}>
            <input
              className={`${inputClass} ${errors.age ? "!border-red-500 dark:!border-red-400" : ""}`}
              value={profile.age}
              onChange={(e) =>
                setProfile((p) => ({ ...p, age: e.target.value.replace(/\D/g, "").slice(0, 2) }))
              }
              placeholder="Ej.: 18"
              inputMode="numeric"
            />
          </Field>

          <Field label="Sexo" error={errors.sex}>
            <div className="mt-2 flex flex-wrap gap-2">
              {sexOptions.map((option) => (
                <motion.button
                  whileHover={prefersReducedMotion ? undefined : { scale: 1.015 }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                  type="button"
                  key={option}
                  onClick={() => setProfile((p) => ({ ...p, sex: option }))}
                  className={`inline-flex min-h-[44px] items-center justify-center rounded-xl border px-3.5 py-2 text-sm font-bold transition-all ${
                    profile.sex === option
                      ? "border-[#0F2B5B] bg-[#0F2B5B] text-white shadow-xs dark:border-sky-400 dark:bg-[#2563EB]"
                      : "border-slate-200/90 bg-white text-slate-600 hover:border-[#1D4ED8]/45 hover:text-[#0B1B3A] dark:border-slate-700/70 dark:bg-[#152544] dark:text-slate-200 dark:hover:border-sky-400/50"
                  }`}
                >
                  {option}
                </motion.button>
              ))}
            </div>
          </Field>

          <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
            <Field label="Localidad" error={errors.locality}>
              <select
                className={`${inputClass} ${errors.locality ? "!border-red-500 dark:!border-red-400" : ""}`}
                value={profile.locality}
                onChange={(e) => setProfile((p) => ({ ...p, locality: e.target.value }))}
              >
                <option value="">Seleccioná una opción</option>
                {localityOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Situación educativa" error={errors.educationStatus}>
              <select
                className={`${inputClass} ${errors.educationStatus ? "!border-red-500 dark:!border-red-400" : ""}`}
                value={profile.educationStatus}
                onChange={(e) => setProfile((p) => ({ ...p, educationStatus: e.target.value }))}
              >
                <option value="">Seleccioná una opción</option>
                {educationOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div
            className={`consent-notice mt-5 rounded-2xl border p-4 transition-colors ${
              errors.dataConsent
                ? "border-red-400/80 bg-red-50/90 dark:border-red-400/50 dark:bg-red-500/10"
                : "border-[#1D4ED8]/18 bg-[#F2F7FF] dark:border-sky-400/20 dark:bg-[#152544]"
            }`}
          >
            <label className="flex min-h-[44px] cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={profile.dataConsent}
                onChange={(e) => setProfile((p) => ({ ...p, dataConsent: e.target.checked }))}
                className="mt-0.5 h-5 w-5 shrink-0 rounded accent-[#1D4ED8] dark:accent-[#3B82F6]"
              />
              <span className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                <strong className="text-[#0B1B3A] dark:text-slate-100">Consentimiento informado.</strong> Acepto que mis
                respuestas se utilicen de forma anónima con fines de orientación y estadística institucional del
                IES N.° 11. Mi nombre y apellido no se guardan ni se envían al servidor.
              </span>
            </label>
            {errors.dataConsent && (
              <span className="mt-2 block text-xs font-semibold text-red-600 dark:text-red-400">
                {errors.dataConsent}
              </span>
            )}
          </div>

          <motion.button
            whileHover={prefersReducedMotion ? undefined : { y: -1 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            onClick={onStart}
            className="ies-btn-primary mt-6 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl px-5 py-4 font-display text-lg font-black"
          >
            Comenzar mi test vocacional <ArrowRight size={20} />
          </motion.button>
          <p className="mt-3 text-center text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            Tu nombre y apellido quedan solo en tu dispositivo para personalizar tu informe PDF y tu tarjeta compartible.
          </p>
        </div>
      </div>
    </motion.div>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="mt-3.5 block text-xs font-extrabold uppercase tracking-wide text-slate-600 dark:text-slate-300">
      {label}
      {children}
      {error && <span className="mt-1 block text-xs font-semibold text-red-600 dark:text-red-400">{error}</span>}
    </label>
  );
}

function QrAccessCard() {
  const [qrDataUrl, setQrDataUrl] = useState("");
  const publicTestUrl = typeof window !== "undefined" ? window.location.origin : "";

  useEffect(() => {
    if (!publicTestUrl) return;
    void QRCode.toDataURL(publicTestUrl, {
      width: 300,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#102D54", light: "#FFFFFF" },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, [publicTestUrl]);

  return (
    <aside className="qr-access-card ies-card mt-6 flex max-w-md items-center gap-4 rounded-[1.5rem] p-4">
      {/* Marco blanco garantizado incluso en modo oscuro para escaneo QR sin fallos */}
      <div className="grid h-[86px] w-[86px] shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-200 bg-white p-2 shadow-xs">
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt="Código QR para acceder al Test Vocacional del IES N.° 11"
            className="h-full w-full object-contain"
          />
        ) : (
          <QrCode className="text-[#0F2B5B]" aria-hidden="true" />
        )}
      </div>
      <div>
        <p className="font-display text-base font-extrabold text-[#0B1B3A] dark:text-slate-100">
          Acceso rápido desde el celular
        </p>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          Escaneá este código QR para realizar o compartir el test y consultar los planes 2027 en cualquier teléfono.
        </p>
      </div>
    </aside>
  );
}

function QuestionStep({
  questionIndex,
  question,
  transitionState,
  selectedAnswer,
  isSubmitting,
  noSignalError,
  onResetAnswers,
  onChoose,
  onBack,
}: {
  questionIndex: number;
  question: (typeof QUESTIONS)[number];
  transitionState: AnswerTransitionState;
  selectedAnswer: number | null;
  isSubmitting: boolean;
  noSignalError: boolean;
  onResetAnswers: () => void;
  onChoose: (index: number) => void;
  onBack: () => void;
}) {
  const pct = ((questionIndex + 1) / QUESTIONS.length) * 100;
  const [sliderValue, setSliderValue] = useState(5);
  const prefersReducedMotion = useReducedMotion();
  const isLocked = transitionState !== "idle" || isSubmitting;
  const remainingLabel = estimateRemainingLabel(questionIndex, QUESTIONS.length);

  // Atajos de teclado 1, 2, 3, 4 en PC para responder con agilidad
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isLocked || question.mode === "slider") return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      const keyMap: Record<string, number> = { "1": 0, "2": 1, "3": 2, "4": 3 };
      const mappedIdx = keyMap[event.key];
      if (mappedIdx !== undefined && question.options[mappedIdx]) {
        event.preventDefault();
        onChoose(mappedIdx);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isLocked, onChoose, question]);

  const optionHints = [
    "Descartar esta actividad",
    "Baja afinidad personal",
    "Buena afinidad e interés",
    "Alta motivación vocacional",
  ];

  return (
    <div className="question-step">
      {/* Navegación y progreso */}
      <div className="mb-5 flex items-center justify-between gap-2">
        <motion.button
          whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
          whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
          onClick={onBack}
          disabled={isLocked}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 text-sm font-bold text-slate-600 shadow-2xs transition hover:border-[#1D4ED8]/40 hover:bg-[#F2F7FF] hover:text-[#0B1B3A] disabled:opacity-50 dark:border-slate-700/70 dark:bg-[#0D172B] dark:text-slate-300 dark:hover:border-sky-400/50 dark:hover:bg-[#152544] dark:hover:text-white"
        >
          <ArrowLeft size={18} /> Atrás
        </motion.button>
        <div className="text-right" aria-live="polite">
          <p className="font-display text-sm font-extrabold text-[#0B1B3A] dark:text-slate-100">
            Situación <span className="font-black text-[#1D4ED8] dark:text-sky-400">{questionIndex + 1}</span> de{" "}
            {QUESTIONS.length}
          </p>
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{remainingLabel}</p>
        </div>
      </div>

      {/* Barra de Progreso (26 situaciones en 2 filas simétricas de 13) */}
      <div className="ies-card mb-7 rounded-2xl p-4">
        <div className="mb-2.5 flex items-center justify-between text-xs font-black uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
          <span>Tu avance</span>
          <span className="text-[#1D4ED8] dark:text-sky-400">{Math.round(pct)}% completado</span>
        </div>
        <div
          className="h-2.5 overflow-hidden rounded-full bg-slate-200/80 dark:bg-[#152544]"
          role="progressbar"
          aria-label="Progreso del test"
          aria-valuemin={0}
          aria-valuemax={QUESTIONS.length}
          aria-valuenow={questionIndex + 1}
        >
          <motion.div
            className="progress-fill h-full rounded-full bg-gradient-to-r from-[#0F2B5B] via-[#1D4ED8] to-[#38bdf8] dark:from-[#2563EB] dark:via-[#3B82F6] dark:to-[#38bdf8]"
            initial={false}
            animate={{ width: `${pct}%` }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
        <div className="progress-segments-grid mt-3" aria-hidden="true">
          {QUESTIONS.map((item, index) => (
            <span
              key={item.id}
              className={`h-1.5 rounded-full transition-colors duration-300 ${
                index < questionIndex
                  ? "bg-[#1D4ED8] dark:bg-[#3B82F6]"
                  : index === questionIndex
                  ? "bg-[#38bdf8] dark:bg-sky-300"
                  : "bg-slate-200/80 dark:bg-[#1b2f55]"
              }`}
            />
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={question.id}
          initial={prefersReducedMotion ? false : { opacity: 0, x: 18 }}
          animate={{ opacity: 1, x: 0 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0, x: -18 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.21, ease: [0.22, 1, 0.36, 1] }}
        >
          <article className="question-card ies-hero-panel relative overflow-hidden rounded-[2rem] p-7 text-white sm:p-10">
            <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-sky-400/15 blur-2xl" />
            <div className="relative">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#38bdf8] to-[#7dd3fc] font-display text-3xl font-black text-[#0B1B3A] shadow-md">
                  {question.icon}
                </div>
                <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold text-sky-200">
                  {question.itemRole === "context" ? "Desafío en contexto real" : "Práctica profesional"}
                </span>
              </div>
              <p className="mb-2 text-xs font-black uppercase tracking-[0.2em] text-sky-200">
                Situación {questionIndex + 1} de {QUESTIONS.length}
              </p>
              <h1 className="font-display text-2xl font-black leading-snug tracking-[-0.03em] sm:text-3xl">
                {question.prompt}
              </h1>
              <p className="mt-4 text-xs font-semibold leading-relaxed text-sky-100/90 sm:text-sm">
                ¿Cuánto te interesaría realizar esta actividad?{" "}
                <span className="hidden opacity-80 sm:inline">(En computadora podés usar las teclas 1, 2, 3 o 4)</span>
              </p>
            </div>
          </article>

          {isSubmitting && (
            <div
              role="status"
              aria-live="polite"
              className="ies-card mt-5 flex items-center gap-4 rounded-2xl p-5"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#EAF2FF] text-[#1D4ED8] dark:bg-sky-500/15 dark:text-sky-300">
                <Loader2 className="animate-spin" size={22} />
              </span>
              <div>
                <p className="font-display text-base font-extrabold text-[#0B1B3A] dark:text-slate-100">
                  Calculando tu resultado…
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                  Estamos procesando tu perfil vocacional sobre las 13 Tecnicaturas Superiores 2027.
                </p>
              </div>
            </div>
          )}

          {noSignalError && !isSubmitting && (
            <div
              role="alert"
              className="mt-5 rounded-2xl border border-amber-400/60 bg-amber-50 p-5 shadow-sm dark:border-amber-400/35 dark:bg-amber-500/10"
            >
              <div className="flex items-start gap-3.5">
                <AlertCircle className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" size={22} />
                <div className="flex-1">
                  <p className="font-display text-base font-extrabold text-[#0B1B3A] dark:text-slate-100">
                    Necesitamos al menos una situación que despierte tu interés
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                    Elegiste «No es para mí» en las 26 situaciones. Para calcular qué tecnicaturas se ajustan mejor a tu perfil, indicá al menos algún nivel de interés en una o más situaciones.
                  </p>
                  <button
                    type="button"
                    onClick={onResetAnswers}
                    className="ies-btn-primary mt-3.5 inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold sm:text-sm"
                  >
                    <RefreshCw size={15} />
                    Reiniciar solo las respuestas (conservar mis datos)
                  </button>
                </div>
              </div>
            </div>
          )}

          {question.mode === "slider" ? (
            <div className="question-options ies-card mt-5 rounded-[1.85rem] p-6">
              <input
                aria-label="Escala de preferencia"
                type="range"
                min="0"
                max="10"
                value={sliderValue}
                onChange={(event) => setSliderValue(Number(event.target.value))}
                className="ies-slider w-full"
              />
            </div>
          ) : (
            <div className="question-options mt-5 grid gap-3 sm:grid-cols-2">
              {question.options.map((option, index) => {
                const isSelected = selectedAnswer === index;
                return (
                  <motion.button
                    key={option.id}
                    type="button"
                    disabled={isLocked}
                    onClick={() => onChoose(index)}
                    whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                    transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className={`group flex min-h-[76px] items-center gap-3.5 rounded-2xl border p-4 text-left transition-all duration-150 disabled:opacity-75 ${
                      isSelected
                        ? "border-[#1D4ED8] bg-[#EAF2FF] ring-2 ring-[#1D4ED8]/25 shadow-[0_8px_22px_-8px_rgba(29,78,216,0.28)] dark:border-sky-400 dark:bg-[#172d54] dark:ring-sky-400/25"
                        : "ies-card hover:border-[#1D4ED8]/50 hover:bg-[#F8FBFF] dark:hover:border-sky-400/50 dark:hover:bg-[#152544]"
                    }`}
                  >
                    <kbd
                      className={`h-10 w-10 shrink-0 font-display text-sm font-black transition-all ${
                        isSelected
                          ? "inline-grid place-items-center rounded-xl bg-[#1D4ED8] text-white shadow-xs dark:bg-[#3B82F6]"
                          : "ies-kbd group-hover:border-[#1D4ED8]/40 group-hover:text-[#0F2B5B] dark:group-hover:border-sky-400/60 dark:group-hover:text-white"
                      }`}
                    >
                      {isSelected ? <Check size={18} strokeWidth={3} /> : index + 1}
                    </kbd>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-extrabold leading-snug text-[#0B1B3A] dark:text-slate-100">
                        {option.label}
                      </span>
                      <span className="mt-0.5 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {optionHints[index] ?? ""}
                      </span>
                    </span>
                    <ChevronRight
                      className={`shrink-0 transition-transform duration-150 ${
                        isSelected
                          ? "translate-x-0.5 text-[#1D4ED8] dark:text-sky-300"
                          : "text-slate-400 group-hover:translate-x-1 group-hover:text-[#1D4ED8] dark:text-slate-500 dark:group-hover:text-sky-300"
                      }`}
                      size={19}
                    />
                  </motion.button>
                );
              })}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function ResultStep({
  name,
  participant,
  result,
  profile,
  onReset,
}: {
  name: string;
  participant: { age: number };
  result: {
    winner: { program: string; score: number; area: string };
    topThree: { program: string; score: number; area: string }[];
  };
  profile: ProgramProfile;
  onReset: () => void;
}) {
  const meta = getAreaMeta(result.winner.area);
  const comparisonRows = buildTopAffinityComparison(result.topThree);
  const ties = useMemo(() => detectTies(result.topThree), [result.topThree]);
  const isWinnerTie = useMemo(() => hasWinnerTie(result.topThree), [result.topThree]);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [shareQr, setShareQr] = useState("");
  const [modalProgram, setModalProgram] = useState<ProgramProfile | null>(null);
  const shareCardRef = useRef<HTMLDivElement>(null);

  const shareUrl = useMemo(
    () =>
      typeof window !== "undefined"
        ? buildResultShareUrl(window.location.origin, result.winner.program)
        : "",
    [result.winner.program]
  );

  useEffect(() => {
    if (!shareUrl) return;
    void QRCode.toDataURL(shareUrl, {
      width: 360,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#102D54", light: "#FFFFFF" },
    })
      .then(setShareQr)
      .catch(() => setShareQr(""));
  }, [shareUrl]);

  const handlePdf = async () => {
    setIsGeneratingPdf(true);
    try {
      await downloadVocationalReport({
        participant: { name, age: participant.age },
        winner: result.winner,
        topThree: result.topThree,
        profile,
      });
      toast.success("Tu informe vocacional personalizado ya se descargó.");
    } catch {
      toast.error("No se pudo generar el PDF. Intentá nuevamente.");
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const downloadShareImage = async () => {
    if (!shareCardRef.current) return;
    setIsGeneratingImage(true);
    try {
      await downloadSocialCardPng(shareCardRef.current, result.winner.program);
      toast.success("Tu tarjeta ya se descargó. ¡Podés compartirla en tus redes!");
    } catch {
      toast.error("No se pudo generar la tarjeta. Intentá nuevamente.");
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const prefersReducedMotion = useReducedMotion();

  const containerVariants: Variants = {
    hidden: { opacity: prefersReducedMotion ? 1 : 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: prefersReducedMotion ? 0 : 0.08,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: prefersReducedMotion ? 1 : 0, y: prefersReducedMotion ? 0 : 14 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: prefersReducedMotion ? 0 : 0.36, ease: [0.22, 1, 0.36, 1] as const },
    },
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      <motion.div variants={itemVariants} className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-50 px-3.5 py-1.5 text-xs font-black uppercase tracking-[0.12em] text-emerald-800 shadow-2xs dark:border-emerald-400/25 dark:bg-emerald-500/15 dark:text-emerald-300">
          <Check size={14} strokeWidth={3} /> Orientación completada · Oferta 2027
        </span>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#1D4ED8] shadow-2xs transition hover:border-[#1D4ED8]/40 hover:bg-[#F2F7FF] dark:border-slate-700/70 dark:bg-[#0D172B] dark:text-sky-300 dark:hover:border-sky-400/50 dark:hover:bg-[#152544]"
        >
          <RefreshCw size={14} /> Reiniciar test
        </button>
      </motion.div>

      {/* Tarjeta de Afinidad Principal */}
      <motion.section
        variants={itemVariants}
        className="result-reveal result-reveal-premium ies-hero-panel relative overflow-hidden rounded-[2rem] px-6 py-9 text-white sm:px-10"
        style={{ boxShadow: `0 24px 60px -16px rgba(11, 27, 58, 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.14)` }}
      >
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-1.5"
          style={{ background: `linear-gradient(90deg, ${meta.color}, #38bdf8)` }}
        />
        <div className="result-rays" />
        <div className="result-orbit result-orbit-one" />
        <div className="result-orbit result-orbit-two" />
        <div className="result-trajectory" aria-hidden="true">
          <span className="result-trajectory-line" />
          <span className="result-trajectory-dot result-trajectory-dot-one" />
          <span className="result-trajectory-dot result-trajectory-dot-two" />
          <span className="result-trajectory-dot result-trajectory-dot-three" />
        </div>
        <div className="result-confetti" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>

        <div className="relative grid gap-7 sm:grid-cols-[auto_1fr] sm:items-center">
          <div className="result-medallion shadow-lg" style={{ background: meta.color }}>
            <Award size={40} strokeWidth={2.2} />
            <span>{meta.icon}</span>
          </div>
          <div>
            <p className="result-kicker">
              <Sparkles size={15} aria-hidden="true" />
              Tu afinidad vocacional principal · Oferta 2027
            </p>
            <p className="result-layer result-layer-one mt-2.5 text-base text-sky-100/90">
              {name}, tu mayor correspondencia vocacional es:
            </p>
            <h1 className="result-title result-layer result-layer-two mt-2 max-w-2xl font-display text-3xl font-black leading-[0.98] tracking-[-0.045em] sm:text-5xl">
              {result.winner.program.replace(/^TS en /, "")}
            </h1>
            <div className="result-layer result-layer-three mt-5 flex flex-wrap items-center gap-2.5">
              <div className="result-area-pill inline-flex items-center gap-2 rounded-xl bg-white/15 px-3 py-2 text-xs font-extrabold ring-1 ring-white/20 sm:text-sm">
                <span>{meta.icon}</span>
                {result.winner.area}
              </div>
              <span className="inline-flex items-center rounded-xl bg-white/20 px-3 py-2 text-xs font-extrabold text-sky-100 sm:text-sm">
                {getAffinityBand(result.winner.score)}
              </span>
              <TurnoBadge turno={profile.turno} variant="onDark" />
              <span className="inline-flex items-center rounded-xl bg-white/12 px-3 py-2 text-xs font-bold text-sky-200">
                {profile.duration}
              </span>
              {profile.curriculum.totalHoursLabel && (
                <span className="inline-flex items-center rounded-xl bg-white/12 px-3 py-2 text-xs font-bold text-sky-100">
                  {profile.curriculum.totalHoursLabel}
                </span>
              )}
              {profile.resolution && (
                <span className="inline-flex items-center rounded-xl bg-white/12 px-3 py-2 text-xs font-bold text-sky-100">
                  {profile.resolution}
                </span>
              )}
              {isWinnerTie && (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#fde68a] px-3 py-2 text-xs font-black text-[#713f12] shadow-2xs sm:text-sm">
                  Empate en 1.er lugar
                </span>
              )}
            </div>

            {/* Descarga directa del folleto oficial de la carrera ganadora y folleto general 2027 */}
            <div className="result-layer result-layer-four mt-6 flex flex-wrap items-center gap-3">
              <a
                href={profile.pdfUrl}
                download={profile.pdfFilename}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 font-display text-xs font-black text-[#0F2B5B] shadow-[0_8px_20px_-6px_rgba(0,0,0,0.35)] transition hover:-translate-y-0.5 hover:bg-sky-50 active:scale-[0.985] sm:text-sm"
              >
                <Download size={17} />
                Descargar plan de estudios oficial (PDF · {profile.pdfSizeLabel})
              </a>
              <a
                href={profile.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-4 py-3 font-display text-xs font-bold text-white transition hover:bg-white/20 active:scale-[0.985] sm:text-sm"
              >
                <ExternalLink size={15} />
                Abrir PDF
              </a>
              <a
                href={INSTITUTIONAL_BROCHURE.pdfUrl}
                download={INSTITUTIONAL_BROCHURE.pdfFilename}
                className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-3 font-display text-xs font-bold text-sky-100 transition hover:bg-white/20 active:scale-[0.985] sm:text-sm"
              >
                <FileText size={15} />
                Cuadernillo 2027 ({INSTITUTIONAL_BROCHURE.pdfSizeLabel})
              </a>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Grilla Perfil + Estructura Curricular Oficial y Podio Top 3 */}
      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <motion.div
          variants={itemVariants}
          className="ies-card space-y-5 rounded-[2rem] p-6 sm:p-8"
        >
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#EAF2FF] text-[#1D4ED8] dark:bg-sky-500/15 dark:text-sky-300">
              <Lightbulb size={20} />
            </span>
            <div>
              <h2 className="font-display text-xl font-extrabold text-[#0B1B3A] dark:text-slate-100">
                Perfil profesional y plan de estudios oficial
              </h2>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Información extraída del diseño curricular vigente del IES N.° 11
              </p>
            </div>
          </div>

          {profile.motto && (
            <p className="inline-flex items-center rounded-full bg-[#EAF2FF] px-3 py-1 text-xs font-extrabold italic text-[#1D4ED8] dark:bg-sky-500/15 dark:text-sky-300">
              «{profile.motto}»
            </p>
          )}
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
            {profile.professionalProfile}
          </p>

          <div className="ies-surface-subtle rounded-2xl p-4">
            <p className="mb-2 text-sm font-extrabold text-[#0B1B3A] dark:text-slate-100">
              Alcances y rol profesional al egresar
            </p>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
              {profile.graduateRole}
            </p>
            <ul className="mt-3 space-y-2">
              {profile.tasks.map((task) => (
                <li key={task} className="flex gap-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                  <Check size={16} className="mt-0.5 shrink-0 text-[#0e8a7d] dark:text-teal-400" strokeWidth={3} />
                  <span>{task}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Acordeón / Tabs interactivos con las materias oficiales de 1.°, 2.° y 3.° año */}
          <CurriculumTabs curriculum={profile.curriculum} accentColor={meta.color} />

          <div className="ies-surface-subtle rounded-2xl p-4">
            <div className="mb-1.5 flex items-center gap-2 text-sm font-extrabold text-[#0B1B3A] dark:text-slate-100">
              <MapPin size={17} className="text-[#1D4ED8] dark:text-sky-400" /> Campo ocupacional en Jujuy y la región
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">{profile.field}</p>
          </div>
        </motion.div>

        {/* Podio Top 3 con acceso rápido al PDF y materias de cada carrera */}
        <motion.div
          variants={itemVariants}
          className="ies-card flex flex-col justify-between rounded-[2rem] p-6 sm:p-8"
        >
          <div>
            <div className="mb-6 flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#EAF2FF] text-[#1D4ED8] dark:bg-sky-500/15 dark:text-sky-300">
                <BarChart3 size={20} />
              </span>
              <div>
                <h2 className="font-display text-xl font-extrabold text-[#0B1B3A] dark:text-slate-100">
                  Tus 3 afinidades destacadas
                </h2>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Explorá y descargá el folleto de cada alternativa
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {result.topThree.map((item, index) => {
                const isTie = ties[index];
                const isFirst = index === 0;
                const band = getAffinityBand(item.score);
                const barWidth = `${Math.min(100, Math.max(0, item.score))}%`;
                const itemVisuals = getAreaVisuals(item.area);
                const itemProfile = PROGRAMS[item.program];

                return (
                  <div
                    key={item.program}
                    className={`result-affinity-row relative overflow-hidden rounded-2xl border p-4 transition-all ${
                      isFirst
                        ? "border-[#1D4ED8]/35 bg-[#F4F8FF] shadow-[0_8px_24px_-10px_rgba(29,78,216,0.2)] dark:border-sky-400/40 dark:bg-[#152544]"
                        : "ies-surface-subtle"
                    }`}
                  >
                    {isFirst && (
                      <div
                        className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${itemVisuals.barGradient}`}
                      />
                    )}
                    <div className="mb-2 flex flex-wrap items-start justify-between gap-2 text-sm font-bold">
                      <span className="text-[#0B1B3A] dark:text-slate-100">
                        <span
                          className={`mr-1.5 font-black ${
                            isFirst
                              ? "text-[#1D4ED8] dark:text-sky-300"
                              : "text-amber-700 dark:text-amber-400"
                          }`}
                        >
                          0{index + 1}
                        </span>
                        {splitName(item.program)}
                      </span>
                      <span className="flex shrink-0 flex-wrap items-center gap-1.5">
                        {itemProfile && <TurnoBadge turno={itemProfile.turno} size="xs" />}
                        <span className="rounded-lg bg-[#EAF2FF] px-2 py-0.5 text-xs font-extrabold text-[#1D4ED8] dark:bg-sky-500/20 dark:text-sky-300">
                          {band}
                        </span>
                        {isTie && (
                          <span className="rounded-md border border-amber-300/70 bg-amber-50 px-1.5 py-0.5 text-[11px] font-extrabold text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-300">
                            Empate
                          </span>
                        )}
                      </span>
                    </div>

                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-200/80 dark:bg-[#0D172B]">
                      <motion.div
                        initial={prefersReducedMotion ? false : { width: 0 }}
                        animate={{ width: barWidth }}
                        transition={{
                          duration: prefersReducedMotion ? 0 : 0.68,
                          delay: prefersReducedMotion ? 0 : 0.1 + index * 0.08,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="result-affinity-fill h-full rounded-full"
                        style={{ backgroundColor: itemVisuals.color }}
                      />
                    </div>

                    {itemProfile && (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setModalProgram(itemProfile)}
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#EAF2FF] px-2.5 py-1 text-[11px] font-extrabold text-[#1D4ED8] transition hover:bg-[#1D4ED8] hover:text-white dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-[#2563EB] dark:hover:text-white"
                        >
                          <BookOpen size={13} />
                          Ver plan de estudios
                        </button>
                        <a
                          href={itemProfile.pdfUrl}
                          download={itemProfile.pdfFilename}
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#0B1B3A] transition hover:border-[#1D4ED8]/50 hover:bg-[#F2F7FF] dark:border-slate-700/70 dark:bg-[#0D172B] dark:text-slate-100 dark:hover:border-sky-400/50 dark:hover:bg-[#1c3259]"
                        >
                          <Download size={12} />
                          Descargar PDF
                        </a>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <p className="result-guidance mt-6 rounded-2xl border border-[#1D4ED8]/15 bg-[#EAF2FF] px-4 py-3 text-xs leading-relaxed text-[#0F2B5B] dark:border-sky-400/20 dark:bg-sky-500/12 dark:text-sky-200 sm:text-sm">
            {ties.some(Boolean)
              ? "Detectamos un nivel de afinidad compartido: descargá y compará los planes de estudio de ambas tecnicaturas para elegir con mayor certeza."
              : "Te recomendamos revisar las materias de 1.°, 2.° y 3.° año de tus tres primeras opciones antes de definir tu preinscripción."}
          </p>
        </motion.div>
      </div>

      {/* Tabla comparativa Top 3 con layout fijo sin recorte horizontal */}
      {comparisonRows.length === 3 && (
        <motion.section
          variants={itemVariants}
          className="result-comparison ies-card overflow-hidden rounded-[1.85rem]"
        >
          <div className="border-b border-slate-200/80 bg-[#F4F8FF] px-6 py-5 dark:border-slate-700/60 dark:bg-[#101D36] sm:px-8">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#EAF2FF] text-[#1D4ED8] dark:bg-sky-500/15 dark:text-sky-300">
                <BarChart3 size={20} />
              </span>
              <div>
                <h2 className="font-display text-xl font-extrabold text-[#0B1B3A] dark:text-slate-100">
                  Compará tus 3 opciones con mayor afinidad
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Síntesis lado a lado de enfoque formativo, espacios troncales, salida laboral y descarga directa de cada plan oficial.
                </p>
              </div>
            </div>
          </div>

          {/* Vista móvil en tarjetas */}
          <div className="space-y-3 px-5 py-4 md:hidden">
            {comparisonRows.map((row) => {
              const rowMeta = getAreaMeta(row.area);
              const fullProg = PROGRAMS[row.program];
              return (
                <article
                  key={row.program}
                  className="comparison-card ies-surface-subtle rounded-2xl p-4"
                >
                  <div className="flex items-start gap-3">
                    <span className="inline-grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#0F2B5B] text-xs font-black text-white dark:bg-[#2563EB]">
                      0{row.position}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-base font-extrabold leading-tight text-[#0B1B3A] dark:text-slate-100">
                        {row.program.replace(/^TS en /, "")}
                      </h3>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#EAF2FF] px-2.5 py-1 text-xs font-extrabold text-[#1D4ED8] dark:bg-sky-500/20 dark:text-sky-300">
                          {row.band}
                        </span>
                        <TurnoBadge turno={row.turno} size="xs" />
                        {row.isTie && (
                          <span className="rounded-full border border-amber-300/70 bg-amber-50 px-2 py-0.5 text-xs font-extrabold text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-300">
                            Empate
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: rowMeta.color }}
                          />
                          {row.area}
                        </span>
                      </div>
                    </div>
                  </div>
                  <dl className="mt-4 space-y-3 text-sm">
                    <div>
                      <dt className="text-xs font-extrabold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400">
                        Enfoque formativo
                      </dt>
                      <dd className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{row.focus}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-extrabold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400">
                        Materias clave
                      </dt>
                      <dd className="mt-1 flex flex-wrap gap-1.5">
                        {row.subjects.map((subject) => (
                          <span
                            key={subject}
                            className="rounded-full bg-[#EAF2FF] px-2 py-1 text-xs font-bold text-[#1D4ED8] dark:bg-sky-500/15 dark:text-sky-300"
                          >
                            {subject}
                          </span>
                        ))}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-extrabold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400">
                        Salida laboral
                      </dt>
                      <dd className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{row.field}</dd>
                    </div>
                  </dl>
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200/75 pt-3 dark:border-slate-700/60">
                    {fullProg && (
                      <button
                        type="button"
                        onClick={() => setModalProgram(fullProg)}
                        className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#EAF2FF] px-3 py-1.5 text-xs font-extrabold text-[#1D4ED8] dark:bg-sky-500/15 dark:text-sky-300"
                      >
                        <BookOpen size={14} /> Ver plan de estudios
                      </button>
                    )}
                    <a
                      href={row.pdfUrl}
                      download={row.pdfFilename}
                      className="ies-btn-primary inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold"
                    >
                      <Download size={14} /> Descargar PDF
                    </a>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Vista escritorio / impresión con table-fixed y anchos porcentuales sin desborde */}
          <div className="hidden px-6 pb-6 pt-3 md:block sm:px-8">
            <table className="w-full table-fixed border-separate border-spacing-0 text-left">
              <caption className="sr-only">
                Comparación de las tres tecnicaturas con mayor afinidad según tus respuestas.
              </caption>
              <colgroup>
                <col className="w-[7%]" />
                <col className="w-[23%]" />
                <col className="w-[26%]" />
                <col className="w-[24%]" />
                <col className="w-[20%]" />
              </colgroup>
              <thead>
                <tr className="text-xs font-extrabold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400">
                  <th scope="col" className="border-b border-slate-200/80 px-2.5 py-3 dark:border-slate-700/60">
                    #
                  </th>
                  <th scope="col" className="border-b border-slate-200/80 px-2.5 py-3 dark:border-slate-700/60">
                    Tecnicatura y área
                  </th>
                  <th scope="col" className="border-b border-slate-200/80 px-2.5 py-3 dark:border-slate-700/60">
                    Enfoque y materias clave
                  </th>
                  <th scope="col" className="border-b border-slate-200/80 px-2.5 py-3 dark:border-slate-700/60">
                    Salida laboral
                  </th>
                  <th scope="col" className="border-b border-slate-200/80 px-2.5 py-3 dark:border-slate-700/60">
                    Plan de estudios
                  </th>
                </tr>
              </thead>
              <tbody>
                {comparisonRows.map((row) => {
                  const rowMeta = getAreaMeta(row.area);
                  const fullProg = PROGRAMS[row.program];
                  return (
                    <tr
                      key={row.program}
                      className="comparison-row align-top text-xs text-slate-600 even:bg-slate-50/70 dark:text-slate-300 dark:even:bg-[#101D36]/65"
                    >
                      <td className="border-b border-slate-200/70 px-2.5 py-4 dark:border-slate-700/50">
                        <span className="inline-grid h-8 w-8 place-items-center rounded-full bg-[#0F2B5B] text-xs font-black text-white dark:bg-[#2563EB]">
                          0{row.position}
                        </span>
                      </td>
                      <th
                        scope="row"
                        className="border-b border-slate-200/70 px-2.5 py-4 font-bold text-[#0B1B3A] dark:border-slate-700/50 dark:text-slate-100"
                      >
                        <span className="block text-sm leading-snug">
                          {row.program.replace(/^TS en /, "")}
                        </span>
                        <span className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: rowMeta.color }}
                          />
                          {row.area}
                        </span>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex rounded-full bg-[#EAF2FF] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1D4ED8] dark:bg-sky-500/20 dark:text-sky-300">
                            {row.band}
                          </span>
                          <TurnoBadge turno={row.turno} size="xs" />
                          {row.isTie && (
                            <span className="inline-flex rounded-full border border-amber-300/70 bg-amber-50 px-2 py-0.5 text-[11px] font-extrabold text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-300">
                              Empate
                            </span>
                          )}
                        </div>
                      </th>
                      <td className="border-b border-slate-200/70 px-2.5 py-4 leading-relaxed dark:border-slate-700/50">
                        <p className="break-words">{row.focus}</p>
                        <div className="mt-2 flex flex-wrap gap-1">
                          {row.subjects.map((subject) => (
                            <span
                              key={subject}
                              className="rounded-lg bg-[#EAF2FF] px-2 py-0.5 text-[11px] font-bold text-[#1D4ED8] dark:bg-sky-500/15 dark:text-sky-300"
                            >
                              {subject}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="border-b border-slate-200/70 px-2.5 py-4 leading-relaxed dark:border-slate-700/50">
                        <p className="break-words">{row.field}</p>
                      </td>
                      <td className="border-b border-slate-200/70 px-2.5 py-4 dark:border-slate-700/50">
                        <div className="flex flex-col gap-2">
                          {fullProg && (
                            <button
                              type="button"
                              onClick={() => setModalProgram(fullProg)}
                              className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl bg-[#EAF2FF] px-3 py-1.5 text-[11px] font-extrabold text-[#1D4ED8] transition hover:bg-[#1D4ED8] hover:text-white dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-[#2563EB] dark:hover:text-white"
                            >
                              <BookOpen size={13} />
                              Ver plan de estudios
                            </button>
                          )}
                          <a
                            href={row.pdfUrl}
                            download={row.pdfFilename}
                            className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#0B1B3A] transition hover:border-[#1D4ED8]/50 hover:bg-[#F2F7FF] dark:border-slate-700/70 dark:bg-[#152544] dark:text-slate-100 dark:hover:border-sky-400/50 dark:hover:bg-[#1c3259]"
                          >
                            <Download size={13} />
                            Descargar PDF
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </motion.section>
      )}

      {/* Acciones Finales Claramente Diferenciadas (4 descargas distintas sin confusión) */}
      <motion.section
        variants={itemVariants}
        className="ies-card rounded-[1.85rem] p-6 sm:p-8"
      >
        <h2 className="font-display text-lg font-black text-[#0B1B3A] dark:text-slate-100 sm:text-xl">
          Descargá tus documentos y material oficial 2027
        </h2>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
          Llevate tu informe personalizado, el plan de estudios oficial de tu carrera principal o el cuadernillo completo del IES N.° 11.
        </p>

        <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
          <motion.button
            type="button"
            whileHover={prefersReducedMotion ? undefined : { y: -1 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
            onClick={handlePdf}
            disabled={isGeneratingPdf}
            className="ies-btn-primary flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl px-5 py-3.5 font-display text-xs font-extrabold disabled:opacity-60 sm:text-sm"
          >
            <FileText size={18} />
            {isGeneratingPdf
              ? "Generando tu informe…"
              : "Descargar mi informe vocacional personalizado (PDF)"}
          </motion.button>

          <a
            href={profile.pdfUrl}
            download={profile.pdfFilename}
            className="flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#0b7a6f] to-[#0e8a7d] px-5 py-3.5 text-center font-display text-xs font-extrabold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_8px_20px_-6px_rgba(14,138,125,0.45)] transition hover:-translate-y-0.5 hover:brightness-105 active:scale-[0.985] sm:text-sm"
          >
            <Download size={18} className="shrink-0" />
            <span>
              Descargar folleto oficial de {result.winner.program.replace(/^TS en /, "")} (PDF)
            </span>
          </a>

          <a
            href={INSTITUTIONAL_BROCHURE.pdfUrl}
            download={INSTITUTIONAL_BROCHURE.pdfFilename}
            className="flex min-h-[50px] items-center justify-center gap-2 rounded-xl border border-[#1D4ED8]/25 bg-[#F2F7FF] px-5 py-3 text-center font-display text-xs font-extrabold text-[#0B1B3A] transition hover:border-[#1D4ED8]/50 hover:bg-[#EAF2FF] active:scale-[0.985] dark:border-sky-400/25 dark:bg-[#152544] dark:text-slate-100 dark:hover:border-sky-400/50 dark:hover:bg-[#1c3259] sm:text-sm"
          >
            <GraduationCap size={18} className="shrink-0 text-[#1D4ED8] dark:text-sky-400" />
            <span>
              Descargar Oferta Educativa 2027 completa (PDF · {INSTITUTIONAL_BROCHURE.pdfSizeLabel})
            </span>
          </a>

          <motion.button
            type="button"
            whileHover={prefersReducedMotion ? undefined : { y: -1 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
            onClick={downloadShareImage}
            disabled={isGeneratingImage}
            className="flex min-h-[50px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#1D4ED8] px-5 py-3 font-display text-xs font-extrabold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_8px_20px_-6px_rgba(2,132,199,0.42)] transition hover:brightness-105 disabled:opacity-60 sm:text-sm"
          >
            <Download size={18} />
            {isGeneratingImage ? "Creando tarjeta…" : "Descargar tarjeta para redes"}
          </motion.button>
        </div>

        {/* QR para celular + Botón reiniciar */}
        <div className="ies-surface-subtle mt-6 flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            {/* Marco blanco garantizado incluso en modo oscuro para escaneo QR sin fallos */}
            <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs">
              {shareQr ? (
                <img
                  src={shareQr}
                  alt="Código QR para abrir tu resultado en el celular"
                  className="h-full w-full object-contain"
                />
              ) : (
                <QrCode className="text-[#0F2B5B]" size={32} />
              )}
            </div>
            <div>
              <p className="font-display text-sm font-extrabold text-[#0B1B3A] dark:text-slate-100">
                Llevá tu tarjeta digital al celular
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Escaneá el QR para abrir tu resultado compartible en tu teléfono.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200/90 bg-white px-4 py-2.5 font-display text-xs font-extrabold text-[#0B1B3A] shadow-2xs transition hover:border-[#1D4ED8]/50 hover:bg-[#F2F7FF] dark:border-slate-700/70 dark:bg-[#0D172B] dark:text-slate-100 dark:hover:border-sky-400/50 dark:hover:bg-[#1c3259] sm:text-sm"
          >
            <RefreshCw size={16} /> Reiniciar test
          </button>
        </div>
      </motion.section>

      {/* Bloque Oficial de Contacto Tel. 3886014588 (solo llamadas) + Facebook IES N.° 11 */}
      <motion.div variants={itemVariants}>
        <InstitutionalContactBanner />
      </motion.div>

      <div className="pointer-events-none fixed left-[-10000px] top-0">
        <SocialResultCard
          ref={shareCardRef}
          programName={result.winner.program}
          profile={profile}
          name={name}
          affinityBand={getAffinityBand(result.winner.score)}
          isTie={isWinnerTie}
        />
      </div>

      <ProgramDetailModal program={modalProgram} onClose={() => setModalProgram(null)} />
    </motion.div>
  );
}

const SocialResultCard = React.forwardRef<
  HTMLDivElement,
  {
    programName: string;
    profile: ProgramProfile;
    name?: string;
    affinityBand?: string;
    isTie?: boolean;
  }
>(({ programName, profile, name, affinityBand = "Afinidad Alta", isTie = false }, ref) => {
  const meta = getAreaMeta(profile.area);
  return (
    <div
      ref={ref}
      className="relative flex h-[1350px] w-[1080px] flex-col overflow-hidden bg-[#102d54] p-20 text-white"
      style={{ fontFamily: "DM Sans, sans-serif" }}
    >
      <div className="absolute -right-44 -top-28 h-[600px] w-[600px] rounded-full bg-[#1976b7]/40" />
      <div className="absolute -bottom-40 -left-24 h-[540px] w-[540px] rounded-full bg-[#75cff7]/20" />
      <div className="relative flex items-center gap-5">
        <img
          src="/logo-ies11-jujuy.jpg"
          alt=""
          aria-hidden="true"
          className="h-24 w-24 rounded-[1.6rem] border-4 border-[#75cff7] object-cover"
        />
        <div>
          <p className="text-2xl font-extrabold tracking-[0.16em] text-[#bfe8ff]">
            IES N.° 11 · «DE JUJUY AL MUNDO»
          </p>
          <p className="mt-1 text-3xl font-bold">Oferta Educativa 2027 · Ingresantes</p>
        </div>
      </div>
      <div className="relative my-auto">
        <p className="text-3xl font-extrabold tracking-[0.15em] text-[#bfe8ff]">
          MI RESULTADO VOCACIONAL
        </p>
        <p className="mt-8 text-4xl font-bold text-[#d8efff]">
          {name ? `${name}, tu afinidad principal es:` : "Tu afinidad principal es:"}
        </p>
        <h1 className="mt-8 text-7xl font-black leading-[0.95] tracking-[-0.05em]">
          {programName.replace(/^TS en /, "")}
        </h1>
        <div className="mt-10 flex flex-wrap items-center gap-4">
          <div
            className="inline-flex items-center gap-3 rounded-full px-6 py-3 text-3xl font-extrabold"
            style={{ background: meta.color }}
          >
            <span>{meta.icon}</span>
            {profile.area}
          </div>
          <span className="inline-flex items-center rounded-full bg-white/20 px-6 py-3 text-3xl font-extrabold text-[#d8efff]">
            {affinityBand}
          </span>
          <span className="inline-flex items-center rounded-full border border-white/25 bg-white/15 px-6 py-3 text-3xl font-extrabold text-white">
            Turno {profile.turno}
          </span>
          {isTie && (
            <span className="inline-flex items-center rounded-full bg-[#ffe082] px-6 py-3 text-3xl font-extrabold text-[#5c3e00]">
              Empate en 1.er lugar
            </span>
          )}
        </div>
        <p className="mt-12 text-2xl font-extrabold tracking-[0.08em] text-[#bfe8ff]">
          PERFIL PROFESIONAL
        </p>
        <p className="mt-4 max-w-[860px] text-3xl leading-relaxed text-[#d8efff]">
          {buildSocialCardSummary(profile.graduateRole)}
        </p>
      </div>
      <div className="relative border-t border-white/25 pt-8">
        <p className="text-2xl font-bold text-[#bfe8ff]">
          Instituto de Educación Superior N.° 11 · Jujuy · Tel. {INSTITUTION_INFO.phone} · IG {INSTITUTIONAL_INFO.instagram.handle}
        </p>
        <p className="mt-2 text-xl text-[#d8efff]">
          {INSTITUTIONAL_INFO.preinscripcion.titulo}: {INSTITUTIONAL_INFO.preinscripcion.periodo} ({INSTITUTIONAL_INFO.preinscripcion.plataformaDominio}) · 13 Tecnicaturas Superiores
        </p>
      </div>
    </div>
  );
});
SocialResultCard.displayName = "SocialResultCard";

function SharedResultLanding({
  programName,
  profile,
}: {
  programName: string;
  profile: ProgramProfile;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);

  const downloadCard = async () => {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      await downloadSocialCardPng(cardRef.current, programName);
      toast.success("La tarjeta se descargó correctamente.");
    } catch {
      toast.error("No se pudo descargar la tarjeta. Intentá nuevamente.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="ies-canvas flex min-h-screen flex-col">
      <div className="mx-auto flex w-full max-w-md items-center justify-between px-4 pt-6">
        <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#1D4ED8] dark:text-sky-400">
          Resultado vocacional · Oferta 2027
        </p>
        <ThemeToggle />
      </div>
      <main className="flex-1 px-4 pb-8 pt-4 sm:pb-12">
        <div className="mx-auto max-w-md">
          <div className="mx-auto h-[446px] w-full max-w-[400px] overflow-hidden rounded-[2rem] shadow-[0_22px_54px_-14px_rgba(11,27,58,0.34)] dark:shadow-[0_24px_60px_-14px_rgba(0,0,0,0.75)] sm:h-[500px]">
            <div className="h-[1350px] w-[1080px] origin-top-left scale-[.33] sm:scale-[.37]">
              <SocialResultCard
                ref={cardRef}
                programName={programName}
                profile={profile}
                affinityBand="Afinidad Alta"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={downloadCard}
            disabled={downloading}
            className="ies-btn-primary mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 font-display text-base font-extrabold disabled:opacity-60"
          >
            <Download size={20} /> {downloading ? "Creando tarjeta…" : "Descargar mi tarjeta"}
          </button>
          {profile.status === "activa" && (
            <a
              href={profile.pdfUrl}
              download={profile.pdfFilename}
              className="mt-3 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0b7a6f] to-[#0e8a7d] px-5 py-3.5 font-display text-sm font-extrabold text-white shadow-xs transition hover:brightness-105"
            >
              <FileText size={18} /> Descargar plan de estudios oficial (PDF)
            </a>
          )}
          <a
            href="/"
            className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200/90 bg-white px-5 py-3.5 font-display text-sm font-extrabold text-[#1D4ED8] transition hover:border-[#1D4ED8]/40 hover:bg-[#F2F7FF] dark:border-slate-700/70 dark:bg-[#0D172B] dark:text-sky-300 dark:hover:border-sky-400/50 dark:hover:bg-[#152544]"
          >
            Hacer el test vocacional 2027
          </a>
        </div>
      </main>
      <InstitutionalFooter />
    </div>
  );
}
