import React from "react";

export function InstitutionalFooter() {
  return (
    <footer className="institutional-footer relative mt-auto border-t border-sky-200/40 bg-gradient-to-b from-[#0b1f44] via-[#091836] to-[#061026] px-4 py-6 text-center text-white dark:border-slate-700/60 dark:from-[#0a1428] dark:via-[#070f20] dark:to-[#050a16] sm:py-7">
      <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#38bdf8] to-transparent opacity-75" />
      <div className="relative mx-auto flex max-w-4xl flex-col items-center justify-center gap-2 sm:gap-2.5">
        <div className="flex items-center gap-2.5">
          <img
            src="/logo-ies11-jujuy.jpg"
            alt="IES N.° 11 Jujuy"
            className="h-6 w-6 rounded-full border border-sky-300/80 object-cover shadow-xs ring-2 ring-sky-400/20"
          />
          <span className="text-xs font-black tracking-wider text-sky-300 uppercase">
            IES N.° 11 · Jujuy
          </span>
        </div>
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
    </footer>
  );
}

export default InstitutionalFooter;
