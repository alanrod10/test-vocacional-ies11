import React from "react";
import { INSTITUTIONAL_INFO } from "@shared/vocational";
import { ExternalLink, Instagram, MapPin, Phone } from "lucide-react";

export function InstitutionalFooter() {
  return (
    <footer className="institutional-footer relative mt-auto border-t border-sky-200/40 bg-gradient-to-b from-[#0b1f44] via-[#091836] to-[#061026] px-4 py-6 text-center text-white dark:border-slate-700/60 dark:from-[#0a1428] dark:via-[#070f20] dark:to-[#050a16] sm:py-7">
      <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#38bdf8] to-transparent opacity-75" />
      <div className="relative mx-auto flex max-w-4xl flex-col items-center justify-center gap-3">
        <div className="flex items-center gap-2.5">
          <img
            src="/logo-ies11-jujuy.jpg"
            alt="IES N.° 11 Jujuy"
            className="h-6 w-6 rounded-full border border-sky-300/80 object-cover shadow-xs ring-2 ring-sky-400/20"
          />
          <span className="text-xs font-black tracking-wider text-sky-300 uppercase">
            IES N.° 11 · San Salvador de Jujuy
          </span>
        </div>

        {/* Datos y canales oficiales */}
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-slate-200">
          <a
            href={INSTITUTIONAL_INFO.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Abrir ubicación del IES N.° 11 en Google Maps"
            className="inline-flex items-center gap-1.5 text-slate-200 underline-offset-4 transition-colors hover:text-white hover:underline"
          >
            <MapPin size={13} className="shrink-0 text-sky-300/90" aria-hidden="true" />
            {INSTITUTIONAL_INFO.direccion}
          </a>
          <a
            href={INSTITUTIONAL_INFO.telefonoUrl}
            aria-label={`Llamar al IES N.° 11 (${INSTITUTIONAL_INFO.telefono})`}
            className="inline-flex items-center gap-1.5 text-slate-200 underline-offset-4 transition-colors hover:text-white hover:underline"
          >
            <Phone size={13} className="shrink-0 text-sky-300/90" aria-hidden="true" />
            Tel. {INSTITUTIONAL_INFO.telefono}
          </a>
          <a
            href={INSTITUTIONAL_INFO.facebook.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Abrir Facebook oficial del IES N.° 11"
            className="inline-flex items-center gap-1.5 text-slate-200 underline-offset-4 transition-colors hover:text-white hover:underline"
          >
            <ExternalLink size={13} className="shrink-0 text-sky-300/90" aria-hidden="true" />
            Facebook oficial
          </a>
          <a
            href={INSTITUTIONAL_INFO.instagram.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Abrir Instagram oficial del IES N.° 11 (${INSTITUTIONAL_INFO.instagram.handle})`}
            className="inline-flex items-center gap-1.5 text-slate-200 underline-offset-4 transition-colors hover:text-white hover:underline"
          >
            <Instagram size={13} className="shrink-0 text-sky-300/90" aria-hidden="true" />
            {INSTITUTIONAL_INFO.instagram.handle}
          </a>
        </div>

        {/* Separación visual entre datos institucionales y firma de desarrollo */}
        <div className="mt-1 flex w-full max-w-2xl flex-col items-center gap-1 border-t border-white/10 pt-3">
          <p className="text-xs font-medium tracking-wide text-slate-300 dark:text-slate-400">
            Desarrollo:{" "}
            <a
              href="https://www.linkedin.com/in/alan-rodrigo-bustamante-52886b364/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-slate-200 underline-offset-4 transition-colors hover:text-white hover:underline dark:text-slate-300 dark:hover:text-slate-100"
            >
              Alan Bustamante
            </a>{" "}
            · Estudiante de Ciencia de Datos e IA (IES N.° 11)
          </p>
          <p className="text-[11px] font-medium text-slate-400">
            Sistema Institucional de Orientación Vocacional para Ingresantes
          </p>
        </div>
      </div>
    </footer>
  );
}

export default InstitutionalFooter;
