import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

export function ThemeToggle({ className = "", showLabel = false }: ThemeToggleProps) {
  const { theme, toggleTheme, switchable } = useTheme();
  const prefersReducedMotion = useReducedMotion();

  if (!switchable || !toggleTheme) {
    return null;
  }

  const isDark = theme === "dark";
  const label = isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro";

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={label}
          aria-pressed={isDark}
          title={label}
          className={`no-print group relative inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl border border-slate-200/90 bg-white/90 px-2.5 text-xs font-extrabold text-[#0F2B5B] shadow-[0_1px_2px_rgba(15,43,91,0.06)] transition-all duration-200 hover:border-[#1D4ED8]/40 hover:bg-[#F2F7FF] hover:text-[#1D4ED8] active:scale-[0.97] dark:border-slate-700/70 dark:bg-[#101D36]/90 dark:text-slate-100 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_2px_8px_rgba(0,0,0,0.3)] dark:hover:border-sky-400/50 dark:hover:bg-[#152544] dark:hover:text-sky-300 ${
            showLabel ? "px-3.5" : "w-10"
          } ${className}`}
        >
          <span className="relative flex h-[18px] w-[18px] items-center justify-center overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              {isDark ? (
                <motion.span
                  key="sun"
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, rotate: -60, scale: 0.65 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, rotate: 60, scale: 0.65 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="flex items-center justify-center text-amber-300"
                >
                  <Sun size={17} strokeWidth={2.3} />
                </motion.span>
              ) : (
                <motion.span
                  key="moon"
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, rotate: 60, scale: 0.65 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, rotate: -60, scale: 0.65 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="flex items-center justify-center text-[#1D4ED8]"
                >
                  <Moon size={16} strokeWidth={2.3} />
                </motion.span>
              )}
            </AnimatePresence>
          </span>
          {showLabel && (
            <span className="hidden sm:inline">{isDark ? "Claro" : "Oscuro"}</span>
          )}
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={8}>
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

export default ThemeToggle;
