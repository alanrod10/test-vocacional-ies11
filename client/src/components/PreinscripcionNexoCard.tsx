import React, { useState } from "react";
import { INSTITUTIONAL_INFO } from "@shared/vocational";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Calendar,
  Check,
  Clock,
  Download,
  ExternalLink,
  FileCheck2,
  Globe,
  Image as ImageIcon,
  Info,
  UserCheck,
} from "lucide-react";

export function PreinscripcionNexoCard({
  id,
}: {
  id?: string;
}) {
  const [aficheOpen, setAficheOpen] = useState(false);
  const pre = INSTITUTIONAL_INFO.preinscripcion;

  return (
    <>
      <section
        id={id}
        aria-labelledby={id ? `${id}-heading` : undefined}
        className="ies-card relative scroll-mt-24 overflow-hidden rounded-[1.85rem] p-5 sm:p-7"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#0F2B5B] via-[#1D4ED8] to-[#0284c7] dark:from-sky-400 dark:via-[#3B82F6] dark:to-cyan-300 print:hidden"
        />

        {/* Encabezado y período oficial */}
        <div className="flex flex-col gap-3 border-b border-slate-200/80 pb-5 dark:border-slate-700/60 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1D4ED8]/20 bg-[#EAF2FF] px-3 py-1 text-[11px] font-black uppercase tracking-[0.13em] text-[#1D4ED8] dark:border-sky-400/25 dark:bg-sky-500/15 dark:text-sky-300 print:border-slate-300 print:bg-white print:text-[#0B1B3A]">
                <Calendar size={13} aria-hidden="true" />
                {pre.titulo}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F2B5B] px-3 py-1 text-[11px] font-extrabold text-sky-100 dark:border dark:border-sky-400/25 dark:bg-[#152544] dark:text-sky-200 print:border print:border-slate-300 print:bg-white print:text-[#0B1B3A]">
                <Globe size={12} aria-hidden="true" />
                {pre.plataformaDominio}
              </span>
            </div>

            <h3
              id={id ? `${id}-heading` : undefined}
              className="mt-2.5 font-display text-xl font-black leading-snug text-[#0B1B3A] dark:text-slate-100 sm:text-2xl"
            >
              {pre.etapa}
            </h3>

            <p className="mt-1.5 inline-flex flex-wrap items-center gap-1.5 text-xs font-extrabold text-[#1D4ED8] dark:text-sky-300 print:text-[#0B1B3A] sm:text-sm">
              <Clock size={15} className="shrink-0" aria-hidden="true" />
              <span>{pre.periodoDetallado}</span>
            </p>
          </div>
        </div>

        {/* Grilla escaneable: Cómo inscribirte + Requisitos digitalizados */}
        <div className="mt-5 grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
          {/* Paso 1: Cómo inscribirte */}
          <div className="ies-surface-subtle flex flex-col justify-between rounded-2xl p-4 sm:p-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#1D4ED8] dark:text-sky-400 print:text-[#0B1B3A]">
                <UserCheck size={15} aria-hidden="true" />
                <span>Cómo inscribirte</span>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200 sm:text-sm">
                Ingresá a{" "}
                <a
                  href={pre.plataformaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-extrabold text-[#1D4ED8] underline decoration-[#1D4ED8]/40 underline-offset-2 transition-colors hover:text-[#0F2B5B] dark:text-sky-300 dark:decoration-sky-300/40 dark:hover:text-white print:text-[#0B1B3A]"
                >
                  {pre.plataformaDominio}
                </a>
                , <strong className="text-[#0B1B3A] dark:text-white">creá tu usuario y contraseña</strong>{" "}
                en la Plataforma «{pre.plataformaNombre}» y completá el formulario online eligiendo la
                tecnicatura superior del <strong>IES N.° 11</strong> que querés cursar.
              </p>
            </div>
            <p className="mt-3 text-[11px] font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
              {pre.pasoPrevio}
            </p>
          </div>

          {/* Paso 2: Requisitos digitalizados */}
          <div className="ies-surface-subtle rounded-2xl p-4 sm:p-5">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#1D4ED8] dark:text-sky-400 print:text-[#0B1B3A]">
              <FileCheck2 size={15} aria-hidden="true" />
              <span>Requisitos digitalizados para el formulario</span>
            </div>
            <ul className="mt-2.5 space-y-2">
              {pre.requisitosDigitales.map((req) => (
                <li
                  key={req}
                  className="flex items-start gap-2.5 text-xs font-semibold leading-relaxed text-[#0B1B3A] dark:text-slate-100 sm:text-sm"
                >
                  <span className="mt-0.5 inline-grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-[#0e8a7d] dark:bg-emerald-500/20 dark:text-teal-300 print:border print:border-slate-400 print:bg-white print:text-[#0B1B3A]">
                    <Check size={12} strokeWidth={3} aria-hidden="true" />
                  </span>
                  <span>{req}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] font-medium leading-relaxed text-slate-500 dark:text-slate-400">
              {pre.notaRequisitos}
            </p>
          </div>
        </div>

        {/* Nota discreta sobre recepción presencial de documentación */}
        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#1D4ED8]/15 bg-[#F2F7FF] px-4 py-3 text-xs leading-relaxed text-slate-700 dark:border-sky-400/20 dark:bg-[#101D36] dark:text-slate-300 print:border-slate-300 print:bg-white print:text-[#0B1B3A]">
          <Info
            size={16}
            className="mt-0.5 shrink-0 text-[#1D4ED8] dark:text-sky-400 print:text-[#0B1B3A]"
            aria-hidden="true"
          />
          <p>
            <strong className="font-extrabold text-[#0B1B3A] dark:text-slate-100">
              Recepción presencial de documentación:
            </strong>{" "}
            {pre.aviso}
          </p>
        </div>

        {/* Acciones claras y paralelas */}
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
          <a
            href={pre.plataformaUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Abrir Plataforma Nexo para realizar la preinscripción online"
            className="ies-btn-primary inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-center font-display text-xs font-extrabold leading-snug sm:w-auto sm:text-sm print:border print:border-slate-400 print:bg-white print:text-[#0B1B3A] print:shadow-none"
          >
            <ExternalLink size={16} className="shrink-0" aria-hidden="true" />
            <span>Ir a Plataforma Nexo ({pre.plataformaDominio})</span>
          </a>

          <button
            type="button"
            onClick={() => setAficheOpen(true)}
            className="no-print inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200/90 bg-white px-4 py-3 font-display text-xs font-extrabold text-[#0F2B5B] shadow-2xs transition hover:border-[#1D4ED8]/45 hover:bg-[#F2F7FF] hover:text-[#1D4ED8] active:scale-[0.985] dark:border-slate-700/70 dark:bg-[#152544] dark:text-slate-100 dark:hover:border-sky-400/50 dark:hover:bg-[#1c3259] dark:hover:text-sky-300 sm:w-auto sm:text-sm"
          >
            <ImageIcon size={16} className="shrink-0 text-[#1D4ED8] dark:text-sky-400" aria-hidden="true" />
            <span>Ver afiche oficial</span>
          </button>
        </div>
      </section>

      {/* Modal accesible con el afiche oficial de Preinscripción 2027 */}
      <Dialog open={aficheOpen} onOpenChange={setAficheOpen}>
        <DialogContent className="ies-card max-h-[92vh] overflow-y-auto rounded-[1.75rem] border-slate-200/90 p-5 text-[#0B1B3A] shadow-2xl dark:border-slate-700/70 dark:bg-[#0D172B] dark:text-slate-100 sm:max-w-2xl sm:p-6">
          <DialogHeader className="pr-6 text-left">
            <DialogTitle className="font-display text-lg font-black leading-snug text-[#0B1B3A] dark:text-slate-100 sm:text-xl">
              Afiche oficial · {pre.titulo} (Plataforma {pre.plataformaNombre})
            </DialogTitle>
            <DialogDescription className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
              {pre.etapa} del IES N.° 11 · {pre.periodoDetallado} en {pre.plataformaDominio}.
            </DialogDescription>
          </DialogHeader>

          <div className="overflow-hidden rounded-2xl border border-slate-200/85 bg-slate-50/80 p-2 dark:border-slate-700/70 dark:bg-[#070D1A]">
            <img
              src={pre.aficheUrl}
              alt="Afiche oficial de Oferta Educativa 2027 del IES N.° 11: 1.ª etapa de preinscripción online bajo Plataforma Nexo (nexo.jujuy.edu.ar) desde el lunes 14 a las 09:00 h hasta el martes 29 de diciembre, con requisitos digitalizados de DNI (frente y dorso) y título secundario sin autenticar o constancia de finalización del nivel secundario."
              loading="lazy"
              className="mx-auto max-h-[62vh] w-auto rounded-xl object-contain"
            />
          </div>

          <DialogFooter className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              <a
                href={pre.aficheUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 font-display text-xs font-extrabold text-[#1D4ED8] transition hover:border-[#1D4ED8]/45 hover:bg-[#EAF2FF] dark:border-slate-700/70 dark:bg-[#152544] dark:text-sky-300 dark:hover:border-sky-400/50 dark:hover:bg-[#1c3259] sm:flex-initial"
              >
                <ExternalLink size={14} aria-hidden="true" />
                <span>Abrir imagen completa</span>
              </a>
              <a
                href={pre.aficheUrl}
                download="afiche-preinscripcion-nexo-2027-ies11.jpeg"
                className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 font-display text-xs font-extrabold text-[#0B1B3A] transition hover:border-[#1D4ED8]/45 hover:bg-[#F2F7FF] dark:border-slate-700/70 dark:bg-[#152544] dark:text-slate-100 dark:hover:border-sky-400/50 dark:hover:bg-[#1c3259] sm:flex-initial"
              >
                <Download size={14} aria-hidden="true" />
                <span>Descargar afiche</span>
              </a>
            </div>

            <DialogClose asChild>
              <button
                type="button"
                className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-[#0F2B5B] px-4 py-2 font-display text-xs font-extrabold text-white transition hover:bg-[#1D4ED8] dark:bg-[#2563EB] dark:hover:bg-sky-500"
              >
                Cerrar
              </button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
