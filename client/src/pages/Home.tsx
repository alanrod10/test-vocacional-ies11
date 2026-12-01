import { ALL_PROGRAMS, AREA_META, INSTITUTION_INFO, PROGRAMS, QUESTIONS } from "@shared/vocational";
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
import { motion, AnimatePresence, type Variants } from "framer-motion";
import {
  AlertCircle, ArrowLeft, ArrowRight, Award, BarChart3, Check, ChevronRight, GraduationCap,
  Download, FileText, Lightbulb, Loader2, MapPin, QrCode, RefreshCw, ShieldCheck, Sparkles,
} from "lucide-react";
import QRCode from "qrcode";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

type Sex = "Femenino" | "Masculino" | "Otro / Prefiero no decir";
type Stage = "register" | "test" | "result";
type ParticipantProfile = { firstName: string; lastName: string; age: string; sex: Sex | ""; locality: string; educationStatus: string; dataConsent: boolean };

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
  "Secundario: 4.º o 5.º año",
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

function splitName(name: string) {
  const parts = name.replace("TS en ", "").split(" ");
  return parts.length > 3 ? `${parts.slice(0, 3).join(" ")}…` : name.replace("TS en ", "");
}

export default function Home() {
  const sharedProgram = new URLSearchParams(window.location.search).get("resultado");
  if (sharedProgram && ALL_PROGRAMS[sharedProgram]) {
    return <SharedResultLanding programName={sharedProgram} profile={ALL_PROGRAMS[sharedProgram]} />;
  }

  const [stage, setStage] = useState<Stage>("register");
  const [profile, setProfile] = useState<ParticipantProfile>(emptyParticipantProfile);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selections, setSelections] = useState<Record<string, string>>({});
  const [displayQuestionIndex, setDisplayQuestionIndex] = useState(0);
  const [result, setResult] = useState<{
    winner: { program: string; score: number; area: string };
    topThree: { program: string; score: number; area: string }[];
  } | null>(null);
  const [isAdvancing, setIsAdvancing] = useState(false);
  const [answerTransition, setAnswerTransition] = useState<AnswerTransitionState>("idle");
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [noSignalError, setNoSignalError] = useState(false);

  const submit = trpc.vocational.submit.useMutation({
    onSuccess: (data) => {
      setResult({ winner: data.winner, topThree: data.topThree });
      setStage("result");
      setIsAdvancing(false);
      setAnswerTransition("idle");
      setSelectedAnswer(null);
      setNoSignalError(false);
      toast.success("Resultado guardado con éxito.");
    },
    onError: (error) => {
      setIsAdvancing(false);
      setAnswerTransition("idle");
      setSelectedAnswer(null);
      const isNoSignal = error.data?.code === "BAD_REQUEST";
      setNoSignalError(isNoSignal);
      toast.error(
        isNoSignal
          ? "Elegí al menos una actividad que te interese mucho para calcular tu afinidad."
          : error.data?.code === "FORBIDDEN"
          ? "El test no se encuentra disponible temporalmente."
          : "No se pudo guardar el resultado. Revisá la conexión e intentá de nuevo."
      );
    },
  });

  const currentQuestion = QUESTIONS[displayQuestionIndex];
  const displayName = [profile.firstName, profile.lastName].filter(Boolean).join(" ");
  const winnerProfile = result ? PROGRAMS[result.winner.program] : null;

  const validateProfile = () => {
    const next: Record<string, string> = {};
    if (profile.firstName.trim().length < 2) next.firstName = "Ingresá al menos 2 letras.";
    if (profile.lastName.trim().length < 2) next.lastName = "Ingresá al menos 2 letras.";
    const age = Number(profile.age);
    if (!Number.isInteger(age) || age < 13 || age > 99) next.age = "Ingresá una edad válida (13 a 99).";
    if (!profile.sex) next.sex = "Elegí una opción para continuar.";
    if (!profile.locality) next.locality = "Elegí una localidad o la opción de preferencia.";
    if (!profile.educationStatus) next.educationStatus = "Contanos tu situación educativa actual.";
    if (!profile.dataConsent) next.dataConsent = "Necesitamos tu consentimiento para guardar el resultado.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const startTest = () => {
    if (validateProfile()) setStage("test");
  };

  const chooseAnswer = (optionIndex: number) => {
    if (isAdvancing || submit.isPending) return;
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
            studyIntent: "Explorar la oferta académica del IES N.° 11",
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
  };

  return (
    <div className="flex min-h-screen flex-col overflow-hidden bg-gradient-to-b from-[#edf6fc] via-[#f4f9fd] to-[#eaf4fb] text-[#102d54]">
      <Header onTestClick={resetTest} />
      <main className="relative mx-auto flex-1 w-full max-w-7xl px-4 pb-12 pt-6 sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute -left-32 top-12 h-80 w-80 rounded-full bg-[#75cff7]/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 top-72 h-80 w-80 rounded-full bg-[#639ee8]/15 blur-3xl" />
        <section className="relative mx-auto max-w-3xl">
          {HISTORICAL_ARCHIVE.enabled ? (
            <HistoricalLanding />
          ) : (
            <>
              {stage === "register" && (
                <Registration
                  profile={profile}
                  setProfile={setProfile}
                  errors={errors}
                  onStart={startTest}
                />
              )}
              {stage === "test" && currentQuestion && (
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
              )}
              {stage === "result" && result && winnerProfile && (
                <ResultStep
                  name={displayName}
                  participant={{ age: Number(profile.age) }}
                  result={result}
                  profile={winnerProfile}
                  onReset={resetTest}
                />
              )}
            </>
          )}
        </section>
      </main>
      <InstitutionalFooter />
    </div>
  );
}

function HistoricalLanding() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mx-auto max-w-3xl py-8 sm:py-14"
    >
      <div className="overflow-hidden rounded-[2rem] border border-[#bfe8ff] bg-white shadow-[0_18px_50px_rgba(21,92,150,0.14)]">
        <div className="bg-[#102d54] px-7 py-9 text-white sm:px-10">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-extrabold uppercase tracking-[0.12em] text-[#bfe8ff]">
            <ShieldCheck size={14} /> Archivo Institucional
          </p>
          <h1 className="mt-5 font-display text-4xl font-black tracking-[-0.05em] sm:text-5xl">
            Orientación Vocacional <span className="text-[#75cff7]">IES N.° 11</span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[#dff3ff]">
            Sistema institucional permanente de orientación para ingresantes. Esta versión conserva los resultados acumulados y las estadísticas de afinidad de las 18 Tecnicaturas Superiores.
          </p>
        </div>
        <div className="p-7 sm:p-10">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl bg-[#f5fbff] p-4">
              <Award className="text-[#1976b7]" size={22} />
              <p className="mt-3 font-display font-extrabold">18 Tecnicaturas</p>
              <p className="mt-1 text-sm text-[#526064]">Catálogo oficial integrado de carreras técnicas.</p>
            </div>
            <div className="rounded-2xl bg-[#f5fbff] p-4">
              <BarChart3 className="text-[#1976b7]" size={22} />
              <p className="mt-3 font-display font-extrabold">Métricas Activas</p>
              <p className="mt-1 text-sm text-[#526064]">Monitoreo institucional de intereses y demandas.</p>
            </div>
            <div className="rounded-2xl bg-[#f5fbff] p-4">
              <GraduationCap className="text-[#1976b7]" size={22} />
              <p className="mt-3 font-display font-extrabold">Formación Superior</p>
              <p className="mt-1 text-sm text-[#526064]">Educación pública, gratuita y de calidad en Jujuy.</p>
            </div>
          </div>
          <a
            href="/admin"
            className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1976b7] px-5 py-4 font-display text-lg font-extrabold text-white shadow-[0_5px_0_#155c96] transition hover:-translate-y-0.5"
          >
            <BarChart3 size={20} /> Acceder al panel de estadísticas
          </a>
        </div>
      </div>
    </motion.div>
  );
}

function Header({ onTestClick }: { onTestClick: () => void }) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#bfe8ff]/80 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-[78px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <button
          onClick={onTestClick}
          className="group flex items-center gap-3.5 text-left"
          aria-label="Ir al inicio del test"
        >
          <img
            src="/logo-ies11-jujuy.jpg"
            alt="Logo institucional IES N.° 11 Jujuy"
            className="h-12 w-12 rounded-2xl border-2 border-[#4db5ed] object-cover shadow-[0_4px_12px_rgba(21,95,152,0.18)] transition-transform duration-200 group-hover:scale-105"
          />
          <div className="leading-tight">
            <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[#1976b7]">
              Orientación Vocacional Institucional
            </p>
            <p className="font-display text-lg font-black tracking-tight text-[#102d54]">
              IES N.° 11 · Jujuy
            </p>
          </div>
        </button>
        <nav className="flex items-center gap-3">
          <a
            href="/admin"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#1976b7]/25 bg-white px-4 py-2 text-xs font-extrabold text-[#155f98] shadow-xs transition hover:bg-[#155f98] hover:text-white sm:text-sm"
          >
            Acceso institucional
          </a>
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
}: {
  profile: ParticipantProfile;
  setProfile: React.Dispatch<React.SetStateAction<ParticipantProfile>>;
  errors: Record<string, string>;
  onStart: () => void;
}) {
  const inputClass =
    "mt-1.5 min-h-[46px] w-full rounded-2xl border bg-white/90 px-4 py-3 text-base font-medium outline-none transition focus:border-[#1976b7] focus:ring-4 focus:ring-[#1976b7]/15";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="grid gap-7 lg:grid-cols-[1fr_0.85fr] lg:items-start"
    >
      <div className="pb-1">
        <p className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-[#bfe8ff] bg-gradient-to-r from-[#dff3ff] to-[#edf7fd] px-3.5 py-1.5 text-xs font-black uppercase tracking-[0.14em] text-[#155f98] shadow-2xs">
          <Sparkles size={14} className="text-[#1976b7]" /> Encontrá tu camino profesional
        </p>
        <h1 className="font-display text-5xl font-black leading-[0.96] tracking-[-0.055em] text-[#102d54] sm:text-6xl">
          Tu futuro en el <br />
          <span className="bg-gradient-to-r from-[#155f98] via-[#1976b7] to-[#3185c7] bg-clip-text text-transparent">
            IES N.° 11
          </span>{" "}
          empieza hoy.
        </h1>
        <p className="mt-5 max-w-md text-lg leading-relaxed text-[#405f73]">
          Explorá <strong>{QUESTIONS.length} micro-actividades vocacionales</strong> contextualizadas y descubrí cuál de las <strong>18 Tecnicaturas Superiores</strong> del{" "}
          <strong>Instituto de Educación Superior N.° 11</strong> tiene mayor afinidad con tus intereses.
        </p>

        <div className="mt-7 flex items-center gap-4 text-sm font-semibold text-[#405f73]">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white font-black text-[#1976b7] shadow-xs">
            {QUESTIONS.length}
          </span>
          <span>micro-actividades RIASEC · alrededor de 4 a 6 minutos</span>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold text-[#405f73]">
          <span className="rounded-full border border-[#d8ecfb] bg-white/80 px-3 py-1.5 shadow-2xs">
            Sin respuestas correctas
          </span>
          <span className="rounded-full border border-[#d8ecfb] bg-white/80 px-3 py-1.5 shadow-2xs">
            100% Anónimo y confidencial
          </span>
          <span className="rounded-full border border-[#d8ecfb] bg-white/80 px-3 py-1.5 shadow-2xs">
            Informe PDF al instante
          </span>
        </div>

        <p className="mt-5 max-w-md text-xs leading-relaxed text-[#687577]">
          Este instrumento orientador permite explorar los planes formativos y conversar con docentes y estudiantes para tomar una decisión informada.
        </p>

        <QrAccessCard />
      </div>

      <div className="relative overflow-hidden rounded-[2.2rem] border border-white/80 bg-white/95 p-6 shadow-[0_20px_60px_rgba(21,92,150,0.12)] backdrop-blur-md sm:p-8">
        <div className="absolute right-[-35px] top-[-36px] h-36 w-36 rounded-full bg-gradient-to-br from-[#bfe8ff] to-[#dff3ff] opacity-60" />
        <div className="relative">
          <div className="mb-6 flex items-center gap-3">
            <img
              src="/logo-ies11-jujuy.jpg"
              alt="IES N.° 11"
              className="h-11 w-11 rounded-xl object-cover shadow-xs"
            />
            <div>
              <p className="font-display text-xl font-extrabold text-[#102d54]">
                Ingresantes IES N.° 11
              </p>
              <p className="text-xs font-medium text-[#5d7487]">
                Completá tus datos para iniciar el test
              </p>
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <Field label="Nombre" error={errors.firstName}>
              <input
                className={`${inputClass} ${errors.firstName ? "border-[#e45542]" : "border-[#dbe0df]"}`}
                value={profile.firstName}
                onChange={(e) => setProfile((p) => ({ ...p, firstName: e.target.value }))}
                placeholder="Tu nombre"
                autoComplete="given-name"
              />
            </Field>
            <Field label="Apellido" error={errors.lastName}>
              <input
                className={`${inputClass} ${errors.lastName ? "border-[#e45542]" : "border-[#dbe0df]"}`}
                value={profile.lastName}
                onChange={(e) => setProfile((p) => ({ ...p, lastName: e.target.value }))}
                placeholder="Tu apellido"
                autoComplete="family-name"
              />
            </Field>
          </div>

          <Field label="Edad" error={errors.age}>
            <input
              className={`${inputClass} ${errors.age ? "border-[#e45542]" : "border-[#dbe0df]"}`}
              value={profile.age}
              onChange={(e) =>
                setProfile((p) => ({ ...p, age: e.target.value.replace(/\D/g, "").slice(0, 2) }))
              }
              placeholder="Ej. 17"
              inputMode="numeric"
            />
          </Field>

          <Field label="Sexo" error={errors.sex}>
            <div className="mt-2 flex flex-wrap gap-2">
              {sexOptions.map((option) => (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  key={option}
                  onClick={() => setProfile((p) => ({ ...p, sex: option }))}
                  className={`inline-flex min-h-[44px] items-center justify-center rounded-xl border px-3.5 py-2 text-sm font-bold transition-all ${
                    profile.sex === option
                      ? "border-[#102d54] bg-[#102d54] text-white shadow-xs"
                      : "border-[#dbe0df] bg-white text-[#526064] hover:border-[#102d54]/40"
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
                className={`${inputClass} ${errors.locality ? "border-[#e45542]" : "border-[#dbe0df]"}`}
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
                className={`${inputClass} ${errors.educationStatus ? "border-[#e45542]" : "border-[#dbe0df]"}`}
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
            className={`consent-notice mt-5 rounded-2xl border p-4 ${
              errors.dataConsent ? "border-[#e45542] bg-[#fff4f1]" : "border-[#bfe8ff] bg-[#f5fbff]"
            }`}
          >
            <label className="flex min-h-[44px] cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={profile.dataConsent}
                onChange={(e) => setProfile((p) => ({ ...p, dataConsent: e.target.checked }))}
                className="mt-0.5 h-5 w-5 shrink-0 accent-[#1976b7]"
              />
              <span className="text-xs leading-relaxed text-[#405f73] sm:text-sm">
                <strong className="text-[#102d54]">Consentimiento informado.</strong> Entiendo que mis
                respuestas se usarán exclusivamente para fines estadísticos y de orientación anónima. Mis
                datos identificatorios NO se almacenan en ninguna base de datos pública.
              </span>
            </label>
            {errors.dataConsent && (
              <span className="mt-2 block text-xs font-medium text-[#d84736]">
                {errors.dataConsent}
              </span>
            )}
          </div>

          <motion.button
            whileHover={{ scale: 1.015, y: -2 }}
            whileTap={{ scale: 0.985 }}
            transition={{ type: "spring", stiffness: 400, damping: 25 }}
            onClick={onStart}
            className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#155f98] to-[#1976b7] px-5 py-4 font-display text-lg font-black text-white shadow-[0_5px_0_#0f4874] transition"
          >
            Comenzar mi test <ArrowRight size={20} />
          </motion.button>
          <p className="mt-3 text-center text-[11px] leading-relaxed text-[#687577]">
            Tu nombre se utiliza de forma local en tu navegador para personalizar tu informe PDF y tarjeta compartible.
          </p>
        </div>
      </div>
    </motion.div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="mt-3.5 block text-xs font-extrabold uppercase tracking-wide text-[#334043]">
      {label}
      {children}
      {error && <span className="mt-1 block text-xs font-medium text-[#d84736]">{error}</span>}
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
    <aside className="qr-access-card mt-7 flex max-w-md items-center gap-4 rounded-[1.65rem] border border-[#bfe8ff]/80 bg-white/90 p-4 shadow-sm backdrop-blur-xs">
      <div className="grid h-[82px] w-[82px] shrink-0 place-items-center overflow-hidden rounded-xl border border-[#d9e6ee] bg-white p-1.5 shadow-2xs">
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt="Código QR para acceder al Test Vocacional del IES N.° 11"
            className="h-full w-full object-contain"
          />
        ) : (
          <QrCode className="text-[#1976b7]" aria-hidden="true" />
        )}
      </div>
      <div>
        <p className="font-display text-base font-extrabold text-[#102d54]">
          Acceso rápido en tu celular
        </p>
        <p className="mt-1 text-xs leading-relaxed text-[#526064]">
          Escaneá este código QR para realizar o compartir la orientación vocacional directamente en cualquier teléfono.
        </p>
        <a
          href={publicTestUrl}
          className="mt-1.5 inline-flex text-xs font-extrabold text-[#1976b7] underline underline-offset-2"
        >
          Copiar enlace directo
        </a>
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
  const modeLabel =
    question.mode === "slider"
      ? "Escala de preferencia"
      : question.mode === "binary"
      ? "Elegí la opción más cercana"
      : question.mode === "preference"
      ? "Tu preferencia"
      : "Micro-actividad vocacional";
  const isLocked = transitionState !== "idle" || isSubmitting;

  return (
    <div className="question-step">
      {/* Navegación y progreso */}
      <div className="mb-5 flex items-center justify-between">
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={onBack}
          disabled={isLocked}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#cfe8f8] bg-white px-3.5 py-2 text-sm font-bold text-[#566366] shadow-2xs transition hover:bg-[#f0f8ff] hover:text-[#102d54] disabled:opacity-50"
        >
          <ArrowLeft size={18} /> Atrás
        </motion.button>
        <p className="font-display text-sm font-extrabold text-[#526064]" aria-live="polite">
          Pregunta <span className="font-black text-[#1976b7]">{questionIndex + 1}</span> de{" "}
          {QUESTIONS.length}
        </p>
      </div>

      {/* Barra de Progreso Mejorada */}
      <div className="mb-8 rounded-2xl border border-[#cfe8f8] bg-white/90 p-4 shadow-sm backdrop-blur-xs">
        <div className="mb-2.5 flex items-center justify-between text-xs font-black uppercase tracking-[0.14em] text-[#526064]">
          <span>Tu progreso</span>
          <span className="text-[#1976b7]">{Math.round(pct)}% completado</span>
        </div>
        <div
          className="h-3 overflow-hidden rounded-full bg-[#dcebf6]"
          role="progressbar"
          aria-label="Progreso del test"
          aria-valuemin={0}
          aria-valuemax={QUESTIONS.length}
          aria-valuenow={questionIndex + 1}
        >
          <motion.div
            className="progress-fill h-full rounded-full bg-gradient-to-r from-[#155f98] via-[#1976b7] to-[#4db5ed]"
            initial={false}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          />
        </div>
        <div className="mt-3 grid grid-cols-12 sm:grid-cols-18 gap-1" aria-hidden="true">
          {QUESTIONS.map((item, index) => (
            <span
              key={item.id}
              className={`h-1.5 rounded-full transition-colors duration-300 ${
                index < questionIndex
                  ? "bg-[#155f98]"
                  : index === questionIndex
                  ? "bg-[#4db5ed]"
                  : "bg-[#dcebf6]"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Tarjeta de Pregunta con Animación Suave */}
      <AnimatePresence mode="wait">
        <motion.div
          key={question.id}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.25, ease: "easeInOut" }}
        >
          <article className="question-card overflow-hidden rounded-[2.2rem] bg-gradient-to-br from-[#102d54] via-[#133766] to-[#0c2444] p-7 text-white shadow-[0_20px_55px_rgba(16,45,84,0.25)] sm:p-10">
            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#4db5ed] to-[#75cff7] font-display text-3xl font-black text-[#102d54] shadow-md">
              {question.icon}
            </div>
            <p className="mb-2 text-xs font-black uppercase tracking-[0.2em] text-[#bfe8ff]">
              Micro-actividad vocacional ({questionIndex + 1} de {QUESTIONS.length})
            </p>
            <h1 className="font-display text-2xl font-black leading-tight tracking-[-0.035em] sm:text-3xl md:text-4xl">
              {question.prompt}
            </h1>
            <p className="mt-4 text-sm font-semibold leading-relaxed text-[#d8efff]">
              Indicá tu afinidad o interés con esta actividad profesional.
            </p>
          </article>

          {isSubmitting && (
            <div
              role="status"
              aria-live="polite"
              className="mt-5 flex items-center gap-4 rounded-2xl border border-[#bfe8ff] bg-white p-5 shadow-sm"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#edf7fd] text-[#1976b7]">
                <Loader2 className="animate-spin" size={22} />
              </span>
              <div>
                <p className="font-display text-base font-extrabold text-[#102d54]">
                  Calculando y guardando tu resultado...
                </p>
                <p className="mt-0.5 text-xs font-medium text-[#526064]">
                  Estamos procesando tu perfil vocacional de forma anónima. Aguardá unos instantes.
                </p>
              </div>
            </div>
          )}

          {noSignalError && !isSubmitting && (
            <div
              role="alert"
              className="mt-5 rounded-2xl border border-[#f3a737]/60 bg-[#fff9ef] p-5 shadow-sm"
            >
              <div className="flex items-start gap-3.5">
                <AlertCircle className="mt-0.5 shrink-0 text-[#c57018]" size={22} />
                <div className="flex-1">
                  <p className="font-display text-base font-extrabold text-[#102d54]">
                    Necesitamos al menos una actividad de tu interés
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#526064] sm:text-sm">
                    Marcaste todas las actividades como indiferentes o sin interés. Para recomendar las tecnicaturas más afines, elegí «Me interesa mucho» en al menos una actividad.
                  </p>
                  <button
                    type="button"
                    onClick={onResetAnswers}
                    className="mt-3.5 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#1976b7] px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#155f98] sm:text-sm"
                  >
                    <RefreshCw size={15} />
                    Reiniciar solo las respuestas (conservar mis datos)
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Opciones Interactivas con Micro-interacciones Fluidas */}
          {question.mode === "slider" ? (
            <div className="question-options mt-5 rounded-[1.85rem] border border-[#d9e6ee] bg-white p-6 shadow-sm">
              <div className="mb-5 flex justify-between gap-4 text-sm font-bold text-[#526064]">
                <span>{question.sliderLabels?.min}</span>
                <span>{question.sliderLabels?.max}</span>
              </div>
              <input
                aria-label="Escala de preferencia"
                aria-valuetext={`${sliderValue} de 10`}
                type="range"
                min="0"
                max="10"
                value={sliderValue}
                onChange={(event) => setSliderValue(Number(event.target.value))}
                className="ies-slider w-full"
              />
              <div className="mt-5 flex items-center justify-between">
                <span className="font-display text-3xl font-black text-[#1976b7]">
                  {sliderValue}/10
                </span>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onChoose(sliderValue)}
                  disabled={isLocked}
                  className={`inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#1976b7] px-6 py-3 font-display font-black text-white shadow-[0_4px_0_#155c96] disabled:opacity-70 ${
                    selectedAnswer !== null ? "answer-option-selected" : ""
                  }`}
                >
                  {selectedAnswer !== null ? <Check size={18} /> : <ArrowRight size={18} />}
                  {selectedAnswer !== null ? "Respuesta elegida" : "Confirmar"}
                </motion.button>
              </div>
            </div>
          ) : (
            <div
              className={`question-options mt-5 grid gap-3.5 ${
                question.mode === "binary" ? "sm:grid-cols-2" : ""
              }`}
            >
              {question.options.map((option, index) => (
                <motion.button
                  key={option.id}
                  disabled={isLocked}
                  onClick={() => onChoose(index)}
                  whileHover={{ scale: 1.012, y: -2 }}
                  whileTap={{ scale: 0.985 }}
                  transition={{ type: "spring", stiffness: 450, damping: 25 }}
                  className={`group flex min-h-[76px] items-center gap-4 rounded-2xl border bg-white p-4 text-left shadow-2xs transition-colors duration-150 ${
                    selectedAnswer === index
                      ? "border-[#1976b7] bg-[#f0f8ff] ring-2 ring-[#1976b7]/30"
                      : "border-[#d9e6ee] hover:border-[#1976b7] hover:bg-[#fcfdfe]"
                  } disabled:opacity-75`}
                >
                  <span
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl font-display text-sm font-black transition-colors ${
                      selectedAnswer === index
                        ? "bg-[#1976b7] text-white"
                        : "bg-[#edf7fd] text-[#1976b7] group-hover:bg-[#1976b7] group-hover:text-white"
                    }`}
                  >
                    {selectedAnswer === index ? (
                      <Check size={18} strokeWidth={3} />
                    ) : (
                      String.fromCharCode(65 + index)
                    )}
                  </span>
                  <span className="flex-1 text-[15px] font-bold leading-snug text-[#334043]">
                    {option.label}
                  </span>
                  <ChevronRight
                    className="shrink-0 text-[#8da6b7] transition-transform group-hover:translate-x-1 group-hover:text-[#1976b7]"
                    size={20}
                  />
                </motion.button>
              ))}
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
  profile: (typeof PROGRAMS)[string];
  onReset: () => void;
}) {
  const meta = AREA_META[result.winner.area as keyof typeof AREA_META];
  const comparisonRows = buildTopAffinityComparison(result.topThree);
  const ties = useMemo(() => detectTies(result.topThree), [result.topThree]);
  const isWinnerTie = useMemo(() => hasWinnerTie(result.topThree), [result.topThree]);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [shareQr, setShareQr] = useState("");
  const shareCardRef = useRef<HTMLDivElement>(null);
  const shareUrl = useMemo(
    () => buildResultShareUrl(window.location.origin, result.winner.program),
    [result.winner.program]
  );

  useEffect(() => {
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
      toast.success("Tu informe PDF ya se descargó.");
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

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.12,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 16 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.45, ease: "easeOut" as const },
    },
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#dff7ef] px-3.5 py-1.5 text-xs font-black uppercase tracking-[0.12em] text-[#08714d] shadow-2xs">
          <Check size={14} strokeWidth={3} /> Orientación completada
        </span>
        <a
          href="/admin"
          className="inline-flex min-h-[44px] items-center text-sm font-bold text-[#1976b7] hover:underline"
        >
          Panel institucional
        </a>
      </motion.div>

      {/* Tarjeta de Afinidad Principal */}
      <motion.section
        variants={itemVariants}
        className="result-reveal result-reveal-premium relative overflow-hidden rounded-[2.2rem] bg-gradient-to-br from-[#102d54] via-[#143b6c] to-[#0c2342] px-7 py-9 text-white shadow-[0_24px_65px_rgba(16,45,84,0.3)] sm:px-10"
      >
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
              Tu afinidad vocacional principal
            </p>
            <p className="result-layer result-layer-one mt-2.5 text-base text-[#d8efff]">
              {name}, tu mayor correspondencia de intereses es:
            </p>
            <h1 className="result-title result-layer result-layer-two mt-2 max-w-2xl font-display text-4xl font-black leading-[0.98] tracking-[-0.05em] sm:text-5xl">
              {result.winner.program.replace("TS en ", "")}
            </h1>
            <div className="result-layer result-layer-three mt-6 flex flex-wrap items-center gap-2.5">
              <div className="result-area-pill inline-flex items-center gap-2 rounded-xl bg-white/15 px-3 py-2 text-sm font-extrabold ring-1 ring-white/20">
                <span>{meta.icon}</span>
                {result.winner.area}
              </div>
              <span className="inline-flex items-center rounded-xl bg-white/20 px-3 py-2 text-sm font-extrabold text-[#d8efff]">
                {getAffinityBand(result.winner.score)}
              </span>
              {isWinnerTie && (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#ffe082] px-3 py-2 text-sm font-black text-[#5c3e00] shadow-2xs">
                  Empate en 1.er lugar
                </span>
              )}
            </div>
            <p className="result-layer result-layer-four mt-4 flex items-center gap-2 text-sm font-semibold text-[#bfe8ff]">
              <img
                src="/logo-ies11-jujuy.jpg"
                alt=""
                className="h-5 w-5 rounded-full object-cover shadow-2xs"
              />
              Carrera oficial del Instituto de Educación Superior N.° 11
            </p>
          </div>
        </div>
      </motion.section>

      {/* Grilla Perfil y Top 3 con Stagger Animation */}
      <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <motion.div
          variants={itemVariants}
          className="rounded-[2rem] border border-white/80 bg-white p-7 shadow-sm"
        >
          <div className="mb-5 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#dff3ff] text-[#1976b7]">
              <Lightbulb size={20} />
            </span>
            <h2 className="font-display text-xl font-extrabold text-[#102d54]">
              Tu perfil formativo
            </h2>
          </div>
          <p className="leading-relaxed text-[#526064]">{profile.profile}</p>

          <div className="mt-5 rounded-2xl border border-[#d5eefa] bg-[#f8fcff] p-4">
            <p className="mb-2 text-sm font-extrabold text-[#102d54]">
              Cómo se ve este perfil en la práctica
            </p>
            <p className="text-sm leading-relaxed text-[#405f73]">
              {profile.professionalProfile}
            </p>
          </div>

          <div className="mt-5 rounded-2xl border border-[#bfe8ff] bg-[#f5fbff] p-4">
            <p className="mb-2 text-sm font-extrabold text-[#102d54]">
              ¿Qué tareas desarrollarás como profesional?
            </p>
            <p className="text-sm leading-relaxed text-[#405f73]">{profile.graduateRole}</p>
            <ul className="mt-3 space-y-2">
              {profile.tasks.map((task) => (
                <li key={task} className="flex gap-2 text-sm leading-relaxed text-[#526064]">
                  <Check size={16} className="mt-0.5 shrink-0 text-[#1976b7]" strokeWidth={3} />
                  {task}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5">
            <p className="mb-3 text-sm font-extrabold text-[#102d54]">
              Materias y espacios troncales
            </p>
            <div className="flex flex-wrap gap-2">
              {profile.subjects.map((subject) => (
                <span
                  key={subject}
                  className="rounded-full bg-[#eaf6ff] px-3 py-1.5 text-xs font-bold text-[#155f98]"
                >
                  {subject}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-6 rounded-2xl bg-[#edf6fc] p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-extrabold text-[#102d54]">
              <MapPin size={17} className="text-[#1976b7]" /> Campo ocupacional en Jujuy
            </div>
            <p className="text-sm leading-relaxed text-[#526064]">{profile.field}</p>
          </div>
        </motion.div>

        {/* Podio Top 3 con Animación de Barras */}
        <motion.div
          variants={itemVariants}
          className="rounded-[2rem] border border-white/80 bg-white p-7 shadow-sm"
        >
          <div className="mb-6 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#e7ecff] text-[#406bff]">
              <BarChart3 size={20} />
            </span>
            <h2 className="font-display text-xl font-extrabold text-[#102d54]">
              Tus 3 afinidades destacadas
            </h2>
          </div>

          <div className="space-y-5">
            {result.topThree.map((item, index) => {
              const isTie = ties[index];
              const band = getAffinityBand(item.score);
              const barWidth = `${Math.min(100, Math.max(0, item.score))}%`;

              return (
                <div key={item.program} className="result-affinity-row">
                  <div className="mb-2 flex items-center justify-between gap-2 text-sm font-bold">
                    <span className="text-[#334043]">
                      <span className="mr-2 font-black text-[#c55337]">0{index + 1}</span>
                      {splitName(item.program)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="font-extrabold text-[#155f98]">{band}</span>
                      {isTie && (
                        <span className="rounded-md border border-[#ffeeba] bg-[#fff3cd] px-1.5 py-0.5 text-[11px] font-extrabold text-[#856404]">
                          Empate
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-[#e9ebe6]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: barWidth }}
                      transition={{ duration: 0.8, delay: 0.15 + index * 0.12, ease: "easeOut" }}
                      className="result-affinity-fill h-full rounded-full"
                      style={{
                        backgroundColor: AREA_META[item.area as keyof typeof AREA_META].color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <p className="result-guidance mt-6 rounded-2xl bg-[#dff3ff] px-4 py-3 text-sm leading-relaxed text-[#155f98]">
            {ties.some(Boolean)
              ? "Existen tecnicaturas con el mismo nivel de afinidad: ambas representan alternativas viables para explorar y dialogar con los docentes del instituto."
              : "Este resultado es un punto de partida para consultar materias, hablar con estudiantes y comparar propuestas antes de definir tu inscripción."}
          </p>
        </motion.div>
      </div>

      {/* Información Institucional */}
      <motion.section
        variants={itemVariants}
        className="overflow-hidden rounded-[1.85rem] border border-[#bfe8ff] bg-white shadow-sm"
      >
        <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-lg font-extrabold text-[#102d54]">
              Propuesta Académica del IES N.° 11
            </p>
            <p className="mt-1 text-sm leading-relaxed text-[#526064]">
              {INSTITUTION_INFO.offer} {INSTITUTION_INFO.enrolment}
            </p>
          </div>
          <a
            href={INSTITUTION_INFO.website}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#1976b7] px-5 py-3 font-display font-extrabold text-white shadow-[0_4px_0_#155c96] transition hover:-translate-y-0.5"
          >
            <ArrowRight size={18} /> Sitio institucional
          </a>
        </div>
      </motion.section>

      {/* Tabla comparativa */}
      {comparisonRows.length === 3 && (
        <motion.section
          variants={itemVariants}
          className="result-comparison overflow-hidden rounded-[1.85rem] border border-[#cfeafb] bg-white shadow-sm"
        >
          <div className="border-b border-[#dceef9] bg-[#f8fcff] px-6 py-5 sm:px-8">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e7ecff] text-[#406bff]">
                <BarChart3 size={20} />
              </span>
              <div>
                <h2 className="font-display text-xl font-extrabold text-[#102d54]">
                  Compará tus 3 opciones con mayor afinidad
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-[#526064]">
                  Analizá el enfoque de cada carrera, sus materias clave y salidas laborales. Te servirá para dialogar con los coordinadores pedagógicos del IES N.° 11.
                </p>
              </div>
            </div>
          </div>
          <div className="space-y-3 px-5 py-4 sm:hidden">
            {comparisonRows.map((row) => (
              <article
                key={row.program}
                className="comparison-card rounded-2xl border border-[#dceef9] bg-[#fbfdff] p-4"
              >
                <div className="flex items-start gap-3">
                  <span className="inline-grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#102d54] text-xs font-black text-white">
                    0{row.position}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-base font-extrabold leading-tight text-[#102d54]">
                      {row.program.replace("TS en ", "")}
                    </h3>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#e7f5ff] px-2.5 py-1 text-xs font-extrabold text-[#155f98]">
                        {row.band}
                      </span>
                      {row.isTie && (
                        <span className="rounded-full border border-[#ffeeba] bg-[#fff3cd] px-2 py-0.5 text-xs font-extrabold text-[#856404]">
                          Empate
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#526064]">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{
                            backgroundColor:
                              AREA_META[row.area as keyof typeof AREA_META].color,
                          }}
                        />
                        {row.area}
                      </span>
                    </div>
                  </div>
                </div>
                <dl className="mt-4 space-y-3 text-sm">
                  <div>
                    <dt className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#526064]">
                      Enfoque formativo
                    </dt>
                    <dd className="mt-1 leading-relaxed text-[#405f73]">{row.focus}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#526064]">
                      Materias clave
                    </dt>
                    <dd className="mt-1 flex flex-wrap gap-1.5">
                      {row.subjects.map((subject) => (
                        <span
                          key={subject}
                          className="rounded-full bg-[#edf7fd] px-2 py-1 text-xs font-bold text-[#155f98]"
                        >
                          {subject}
                        </span>
                      ))}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#526064]">
                      Campo laboral
                    </dt>
                    <dd className="mt-1 leading-relaxed text-[#405f73]">{row.field}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
          <div className="hidden sm:block">
            <div
              className="overflow-x-auto px-6 pb-6 pt-3 sm:px-8"
              role="region"
              aria-label="Tabla comparativa de las tres afinidades principales"
              tabIndex={0}
            >
              <table className="w-full min-w-[900px] border-separate border-spacing-0 text-left">
                <caption className="sr-only">
                  Comparación de las tres tecnicaturas con mayor afinidad según tus respuestas.
                </caption>
                <thead>
                  <tr className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#526064]">
                    <th scope="col" className="border-b border-[#dceef9] px-3 py-3">
                      Orden
                    </th>
                    <th scope="col" className="border-b border-[#dceef9] px-3 py-3">
                      Tecnicatura y afinidad
                    </th>
                    <th scope="col" className="border-b border-[#dceef9] px-3 py-3">
                      Área
                    </th>
                    <th scope="col" className="border-b border-[#dceef9] px-3 py-3">
                      Enfoque
                    </th>
                    <th scope="col" className="border-b border-[#dceef9] px-3 py-3">
                      Materias clave
                    </th>
                    <th scope="col" className="border-b border-[#dceef9] px-3 py-3">
                      Campo laboral
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {comparisonRows.map((row) => (
                    <tr
                      key={row.program}
                      className="comparison-row align-top text-sm text-[#405f73] even:bg-[#f9fcfe]"
                    >
                      <td className="border-b border-[#e3f0f8] px-3 py-4">
                        <span className="inline-grid h-8 w-8 place-items-center rounded-full bg-[#102d54] text-xs font-black text-white">
                          0{row.position}
                        </span>
                      </td>
                      <th
                        scope="row"
                        className="border-b border-[#e3f0f8] px-3 py-4 font-bold text-[#102d54]"
                      >
                        <span className="block min-w-44">{row.program.replace("TS en ", "")}</span>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex rounded-full bg-[#e7f5ff] px-2.5 py-1 text-xs font-extrabold text-[#155f98]">
                            {row.band}
                          </span>
                          {row.isTie && (
                            <span className="inline-flex rounded-full border border-[#ffeeba] bg-[#fff3cd] px-2 py-0.5 text-xs font-extrabold text-[#856404]">
                              Empate
                            </span>
                          )}
                        </div>
                      </th>
                      <td className="border-b border-[#e3f0f8] px-3 py-4">
                        <span className="inline-flex items-center gap-2 font-semibold">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{
                              backgroundColor:
                                AREA_META[row.area as keyof typeof AREA_META].color,
                            }}
                          />
                          {row.area}
                        </span>
                      </td>
                      <td className="border-b border-[#e3f0f8] px-3 py-4 leading-relaxed">
                        <p className="min-w-52 max-w-64">{row.focus}</p>
                      </td>
                      <td className="border-b border-[#e3f0f8] px-3 py-4">
                        <div className="flex min-w-48 flex-wrap gap-1.5">
                          {row.subjects.map((subject) => (
                            <span
                              key={subject}
                              className="rounded-full bg-[#edf7fd] px-2 py-1 text-xs font-bold text-[#155f98]"
                            >
                              {subject}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="border-b border-[#e3f0f8] px-3 py-4 leading-relaxed">
                        <p className="min-w-56 max-w-72">{row.field}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </motion.section>
      )}

      {/* Llevá tu resultado al celular */}
      <motion.section
        variants={itemVariants}
        className="overflow-hidden rounded-[1.85rem] border border-[#d8ecfb] bg-[#f5fbff] p-6 shadow-sm"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="grid h-28 w-28 shrink-0 place-items-center overflow-hidden rounded-2xl border border-[#bfe8ff] bg-white p-2 shadow-2xs">
            {shareQr ? (
              <img
                src={shareQr}
                alt="Código QR para abrir la tarjeta de resultado en el celular"
                className="h-full w-full object-contain"
              />
            ) : (
              <QrCode className="text-[#1976b7]" size={40} />
            )}
          </div>
          <div>
            <p className="font-display text-lg font-extrabold text-[#102d54]">
              Guardá y compartí tu tarjeta en el celular
            </p>
            <p className="mt-1 text-sm leading-relaxed text-[#526064]">
              Escaneá este código QR para abrir tu tarjeta digital personalizada y compartirla con amigos o en tus redes sociales.
            </p>
          </div>
        </div>
      </motion.section>

      {/* Botones de Acción */}
      <motion.div variants={itemVariants} className="grid gap-3.5 sm:grid-cols-2">
        <motion.button
          whileHover={{ scale: 1.015, y: -2 }}
          whileTap={{ scale: 0.985 }}
          onClick={handlePdf}
          disabled={isGeneratingPdf}
          className="flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-[#102d54] px-5 py-3.5 font-display font-extrabold text-white shadow-[0_4px_0_#071a33] transition disabled:opacity-60"
        >
          <FileText size={18} /> {isGeneratingPdf ? "Generando informe…" : "Descargar informe PDF"}
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.015, y: -2 }}
          whileTap={{ scale: 0.985 }}
          onClick={downloadShareImage}
          disabled={isGeneratingImage}
          className="flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-[#1976b7] px-5 py-3.5 font-display font-extrabold text-white shadow-[0_4px_0_#155c96] transition disabled:opacity-60"
        >
          <Download size={18} />{" "}
          {isGeneratingImage ? "Creando tarjeta…" : "Descargar tarjeta para redes"}
        </motion.button>
        <a
          href="/admin"
          className="flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border border-[#1976b7]/25 bg-white px-5 py-3.5 font-display font-extrabold text-[#155f98] shadow-2xs transition hover:border-[#1976b7]"
        >
          <BarChart3 size={18} /> Acceso institucional
        </a>
        <motion.button
          whileHover={{ scale: 1.015, y: -2 }}
          whileTap={{ scale: 0.985 }}
          onClick={onReset}
          className="flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border border-[#102d54]/20 bg-white px-5 py-3.5 font-display font-extrabold text-[#102d54] shadow-2xs transition hover:border-[#102d54]"
        >
          <RefreshCw size={18} /> Realizar otra consulta
        </motion.button>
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
    </motion.div>
  );
}

const SocialResultCard = React.forwardRef<
  HTMLDivElement,
  {
    programName: string;
    profile: (typeof PROGRAMS)[string];
    name?: string;
    affinityBand?: string;
    isTie?: boolean;
  }
>(({ programName, profile, name, affinityBand = "Afinidad Alta", isTie = false }, ref) => {
  const meta = AREA_META[profile.area as keyof typeof AREA_META];
  return (
    <div
      ref={ref}
      className="relative flex h-[1350px] w-[1080px] flex-col overflow-hidden bg-[#102d54] p-20 text-white"
      style={{ fontFamily: "Nunito, sans-serif" }}
    >
      <div className="absolute -right-44 -top-28 h-[600px] w-[600px] rounded-full bg-[#1976b7]/40" />
      <div className="absolute -bottom-40 -left-24 h-[540px] w-[540px] rounded-full bg-[#75cff7]/20" />
      <div className="relative flex items-center gap-5">
        <img
          src="/logo-ies11-jujuy.jpg"
          alt=""
          className="h-24 w-24 rounded-[1.6rem] border-4 border-[#75cff7] object-cover"
        />
        <div>
          <p className="text-2xl font-extrabold tracking-[0.16em] text-[#bfe8ff]">IES N.° 11 · JUJUY</p>
          <p className="mt-1 text-3xl font-bold">Orientación Vocacional · Ingresantes</p>
        </div>
      </div>
      <div className="relative my-auto">
        <p className="text-3xl font-extrabold tracking-[0.15em] text-[#bfe8ff]">
          MI RESULTADO VOCACIONAL
        </p>
        <p className="mt-8 text-4xl font-bold text-[#d8efff]">
          {name ? `${name}, tu afinidad principal es` : "Tu afinidad principal es"}
        </p>
        <h1 className="mt-8 text-8xl font-black leading-[0.94] tracking-[-0.06em]">
          {programName.replace("TS en ", "")}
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
          {isTie && (
            <span className="inline-flex items-center rounded-full bg-[#ffe082] px-6 py-3 text-3xl font-extrabold text-[#5c3e00]">
              Empate en 1.er lugar
            </span>
          )}
        </div>
        <p className="mt-12 text-2xl font-extrabold tracking-[0.08em] text-[#bfe8ff]">
          PERFIL, EN BREVE
        </p>
        <p className="mt-4 max-w-[830px] text-3xl leading-relaxed text-[#d8efff]">
          {buildSocialCardSummary(profile.graduateRole)}
        </p>
      </div>
      <div className="relative border-t border-white/25 pt-8">
        <p className="text-2xl font-bold text-[#bfe8ff]">
          Instituto de Educación Superior N.° 11 · Jujuy
        </p>
        <p className="mt-2 text-xl text-[#d8efff]">
          Descubrí las 18 Tecnicaturas Superiores y proyectá tu futuro profesional.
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
  profile: (typeof PROGRAMS)[string];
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
    <div className="flex min-h-screen flex-col bg-[#eaf6ff]">
      <main className="flex-1 px-4 py-8 sm:py-12">
        <div className="mx-auto max-w-md">
          <p className="mb-4 text-center text-sm font-extrabold uppercase tracking-[0.12em] text-[#155f98]">
            Tu resultado vocacional
          </p>
          <div className="mx-auto h-[446px] w-full max-w-[400px] overflow-hidden rounded-[2rem] shadow-[0_18px_50px_rgba(16,45,84,0.2)] sm:h-[500px]">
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
            onClick={downloadCard}
            disabled={downloading}
            className="mt-6 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1976b7] px-5 py-4 font-display text-lg font-extrabold text-white shadow-[0_5px_0_#155c96] transition hover:-translate-y-0.5 disabled:opacity-60"
          >
            <Download size={20} /> {downloading ? "Creando tarjeta…" : "Descargar mi tarjeta"}
          </button>
          <a
            href="/"
            className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-[#1976b7]/20 bg-white px-5 py-4 font-display font-extrabold text-[#155f98]"
          >
            Volver al inicio
          </a>
        </div>
      </main>
      <InstitutionalFooter />
    </div>
  );
}
