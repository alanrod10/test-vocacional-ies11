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
  Building2,
  Calendar,
  Check,
  Clock,
  Download,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  MapPin,
} from "lucide-react";

export function PreinscripcionNexoCard({
  id,
}: {
  id?: string;
}) {
  const [aficheOpen, setAficheOpen] = useState(false);
  const pre = INSTITUTIONAL_INFO.preinscripcion;
  const aficheVersionedUrl = `${pre.aficheUrl}?v=2`;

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

        {/* Encabezado, período general y acceso al afiche oficial */}
        <div className="flex flex-col gap-3.5 border-b border-slate-200/80 pb-5 dark:border-slate-700/60 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1D4ED8]/20 bg-[#EAF2FF] px-3 py-1 text-[11px] font-black uppercase tracking-[0.13em] text-[#1D4ED8] dark:border-sky-400/25 dark:bg-sky-500/15 dark:text-sky-300 print:border-slate-300 print:bg-white print:text-[#0B1B3A]">
                <Calendar size={13} aria-hidden="true" />
                {pre.titulo} · {pre.periodo}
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

            <p className="mt-1.5 text-xs font-semibold leading-relaxed text-slate-600 dark:text-slate-300 print:text-[#0B1B3A] sm:text-sm">
              Completá primero tu solicitud online en la Plataforma {pre.plataformaNombre} y luego
              confirmá tu preinscripción de forma presencial en el{" "}
              <strong className="font-extrabold text-[#0B1B3A] dark:text-slate-100">
                IES N.° 11
              </strong>
              .
            </p>
          </div>

          <button
            type="button"
            onClick={() => setAficheOpen(true)}
            className="no-print inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200/90 bg-white px-4 py-2.5 font-display text-xs font-extrabold text-[#0F2B5B] shadow-2xs transition hover:border-[#1D4ED8]/45 hover:bg-[#F2F7FF] hover:text-[#1D4ED8] active:scale-[0.985] dark:border-slate-700/70 dark:bg-[#152544] dark:text-slate-100 dark:hover:border-sky-400/50 dark:hover:bg-[#1c3259] dark:hover:text-sky-300 sm:w-auto sm:text-sm"
          >
            <ImageIcon
              size={16}
              className="shrink-0 text-[#1D4ED8] dark:text-sky-400"
              aria-hidden="true"
            />
            <span>Ver afiche oficial</span>
          </button>
        </div>

        {/* Grilla equilibrada en 2 pasos: 1 columna en móvil (360px+) y 2 columnas en escritorio */}
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {/* Paso 1: Preinscripción online en Plataforma Nexo */}
          <div className="ies-surface-subtle flex flex-col justify-between rounded-2xl p-4 sm:p-5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#1D4ED8] dark:text-sky-400 print:text-[#0B1B3A]">
                  <span className="inline-grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#1D4ED8] font-display text-xs font-black text-white dark:bg-sky-400 dark:text-[#070D1A] print:border print:border-slate-500 print:bg-white print:text-[#0B1B3A]">
                    1
                  </span>
                  <span>Online · {pre.paso1.periodo}</span>
                </span>
              </div>

              <h4 className="mt-2.5 font-display text-base font-black leading-snug text-[#0B1B3A] dark:text-slate-100 sm:text-lg">
                {pre.paso1.titulo}
              </h4>

              <ol className="mt-3 space-y-2.5">
                {pre.paso1.pasos.map((paso) => (
                  <li
                    key={paso}
                    className="flex items-start gap-2.5 text-xs font-semibold leading-relaxed text-[#0B1B3A] dark:text-slate-100 sm:text-sm"
                  >
                    <span className="mt-0.5 inline-grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-[#0e8a7d] dark:bg-emerald-500/20 dark:text-teal-300 print:border print:border-slate-400 print:bg-white print:text-[#0B1B3A]">
                      <Check size={12} strokeWidth={3} aria-hidden="true" />
                    </span>
                    <span>{paso}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-5 pt-1">
              <a
                href={pre.plataformaUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Abrir Plataforma Nexo para realizar la preinscripción online"
                className="ies-btn-primary inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-center font-display text-xs font-extrabold leading-snug sm:text-sm print:border print:border-slate-400 print:bg-white print:text-[#0B1B3A] print:shadow-none"
              >
                <ExternalLink size={16} className="shrink-0" aria-hidden="true" />
                <span>Ir a Plataforma Nexo ({pre.plataformaDominio})</span>
              </a>
            </div>
          </div>

          {/* Paso 2: Confirmación presencial en el IES N.° 11 */}
          <div className="ies-surface-subtle flex flex-col justify-between rounded-2xl p-4 sm:p-5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#0e8a7d] dark:text-teal-300 print:text-[#0B1B3A]">
                  <span className="inline-grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#0F2B5B] font-display text-xs font-black text-white dark:bg-teal-400 dark:text-[#070D1A] print:border print:border-slate-500 print:bg-white print:text-[#0B1B3A]">
                    2
                  </span>
                  <span>Presencial · {pre.paso2.fechas}</span>
                </span>
              </div>

              <h4 className="mt-2.5 font-display text-base font-black leading-snug text-[#0B1B3A] dark:text-slate-100 sm:text-lg">
                {pre.paso2.titulo}
              </h4>

              {/* Recuadro destacado con días y horarios de atención presencial */}
              <div className="mt-3 rounded-xl border border-[#1D4ED8]/20 bg-[#EAF2FF]/85 p-3.5 text-xs leading-relaxed text-[#0B1B3A] dark:border-sky-400/25 dark:bg-[#0D172B]/90 dark:text-slate-100 print:border-slate-300 print:bg-white print:text-[#0B1B3A] sm:text-sm">
                <div className="flex items-start gap-2 font-extrabold text-[#0F2B5B] dark:text-sky-300 print:text-[#0B1B3A]">
                  <Clock size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>Días {pre.paso2.fechas}</span>
                </div>
                <p className="mt-1.5 pl-[23px] text-xs font-semibold text-slate-700 dark:text-slate-200 print:text-[#0B1B3A] sm:text-[13px]">
                  Por la mañana:{" "}
                  <strong className="font-extrabold text-[#0B1B3A] dark:text-white">
                    {pre.paso2.horarioManana}
                  </strong>{" "}
                  · Por la tarde:{" "}
                  <strong className="font-extrabold text-[#0B1B3A] dark:text-white">
                    {pre.paso2.horarioTarde}
                  </strong>
                  .
                </p>
              </div>

              <p className="mt-3.5 text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 print:text-[#0B1B3A]">
                Requisitos para confirmar en el instituto
              </p>

              <ul className="mt-2 space-y-2.5">
                {pre.paso2.requisitos.map((req) => (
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
            </div>

            <div className="mt-5 border-t border-slate-200/80 pt-3.5 dark:border-slate-700/60">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 print:text-[#0B1B3A]">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Building2
                    size={14}
                    className="shrink-0 text-[#1D4ED8] dark:text-sky-400"
                    aria-hidden="true"
                  />
                  <span>Sede: {INSTITUTIONAL_INFO.direccion}</span>
                </span>
                <a
                  href={INSTITUTIONAL_INFO.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Abrir ubicación de la sede del IES N.° 11 en Google Maps"
                  className="inline-flex items-center gap-1 font-extrabold text-[#1D4ED8] underline decoration-[#1D4ED8]/40 underline-offset-2 transition-colors hover:text-[#0F2B5B] dark:text-sky-300 dark:decoration-sky-300/40 dark:hover:text-white print:text-[#0B1B3A]"
                >
                  <MapPin size={13} className="shrink-0" aria-hidden="true" />
                  <span>Google Maps</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Modal accesible con el afiche oficial actualizado de Preinscripción 2027 */}
      <Dialog open={aficheOpen} onOpenChange={setAficheOpen}>
        <DialogContent className="ies-card max-h-[92vh] overflow-y-auto rounded-[1.75rem] border-slate-200/90 p-5 text-[#0B1B3A] shadow-2xl dark:border-slate-700/70 dark:bg-[#0D172B] dark:text-slate-100 sm:max-w-2xl sm:p-6">
          <DialogHeader className="pr-6 text-left">
            <DialogTitle className="font-display text-lg font-black leading-snug text-[#0B1B3A] dark:text-slate-100 sm:text-xl">
              Afiche oficial · {pre.titulo} (Plataforma {pre.plataformaNombre})
            </DialogTitle>
            <DialogDescription className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
              {pre.etapa} · Online {pre.periodo.toLowerCase()} en {pre.plataformaDominio} y
              confirmación presencial los días {pre.paso2.fechas} ({pre.paso2.horarioManana} y{" "}
              {pre.paso2.horarioTarde}).
            </DialogDescription>
          </DialogHeader>

          <div className="overflow-hidden rounded-2xl border border-slate-200/85 bg-slate-50/80 p-2 dark:border-slate-700/70 dark:bg-[#070D1A]">
            <img
              src={aficheVersionedUrl}
              alt="Afiche oficial de Oferta Educativa 2027 del IES N.° 11 — Preinscripción 2027 del 14 al 29 de diciembre en 2 pasos: 1) ingresar a la Plataforma Nexo (nexo.jujuy.edu.ar), crear cuenta, completar la solicitud, adjuntar en formato JPG o PDF DNI y título de nivel secundario o equivalente, constancia de título en trámite o de finalización de estudios secundarios, y descargar o imprimir la constancia; 2) confirmar la preinscripción en el IES N.° 11 (Alvear 1151, Centro) los días 28, 29 y 30 de diciembre de 7:30 a 12:00 h y de 14:00 a 19:00 h presentando la constancia de Nexo impresa por duplicado y bono contribución."
              loading="lazy"
              className="mx-auto max-h-[62vh] w-auto rounded-xl object-contain"
            />
          </div>

          <DialogFooter className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              <a
                href={aficheVersionedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 font-display text-xs font-extrabold text-[#1D4ED8] transition hover:border-[#1D4ED8]/45 hover:bg-[#EAF2FF] dark:border-slate-700/70 dark:bg-[#152544] dark:text-sky-300 dark:hover:border-sky-400/50 dark:hover:bg-[#1c3259] sm:flex-initial"
              >
                <ExternalLink size={14} aria-hidden="true" />
                <span>Abrir imagen completa</span>
              </a>
              <a
                href={aficheVersionedUrl}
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
