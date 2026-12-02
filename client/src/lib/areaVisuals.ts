import { getAreaMeta } from "@shared/vocational";

export type AreaVisualTokens = {
  icon: string;
  /** Primary semantic color from AREA_META (light mode / charts) */
  color: string;
  /** Luminous accent optimized for dark backgrounds */
  darkColor: string;
  /** Tailwind classes for adaptive area pill badges (light + dark WCAG AA) */
  badgeClass: string;
  /** Tailwind classes for subtle top accent strip */
  barGradient: string;
};

const AREA_VISUAL_MAP: Record<string, Omit<AreaVisualTokens, "icon" | "color">> = {
  "Salud y Atención a las Personas": {
    darkColor: "#2dd4bf",
    badgeClass:
      "bg-[#def7f4] text-[#0b6e64] border border-[#0e8a7d]/20 dark:bg-[#0e8a7d]/20 dark:text-[#5eead4] dark:border-[#2dd4bf]/30",
    barGradient: "from-[#0e8a7d] to-[#2dd4bf]",
  },
  "Salud y Bienestar": {
    darkColor: "#2dd4bf",
    badgeClass:
      "bg-[#def7f4] text-[#0b6e64] border border-[#0e8a7d]/20 dark:bg-[#0e8a7d]/20 dark:text-[#5eead4] dark:border-[#2dd4bf]/30",
    barGradient: "from-[#0e8a7d] to-[#2dd4bf]",
  },
  "Informática y Tecnología": {
    darkColor: "#60a5fa",
    badgeClass:
      "bg-[#e2ecff] text-[#1d4ed8] border border-[#2563eb]/20 dark:bg-[#2563eb]/22 dark:text-[#93c5fd] dark:border-[#60a5fa]/30",
    barGradient: "from-[#1d4ed8] to-[#60a5fa]",
  },
  "Tecnología e Innovación": {
    darkColor: "#60a5fa",
    badgeClass:
      "bg-[#e2ecff] text-[#1d4ed8] border border-[#2563eb]/20 dark:bg-[#2563eb]/22 dark:text-[#93c5fd] dark:border-[#60a5fa]/30",
    barGradient: "from-[#1d4ed8] to-[#60a5fa]",
  },
  "Energía, Ambiente y Seguridad": {
    darkColor: "#fbbf24",
    badgeClass:
      "bg-[#fef3c7] text-[#9a5708] border border-[#d97706]/22 dark:bg-[#d97706]/22 dark:text-[#fcd34d] dark:border-[#fbbf24]/30",
    barGradient: "from-[#d97706] to-[#fbbf24]",
  },
  "Industria, Ambiente y Seguridad": {
    darkColor: "#fbbf24",
    badgeClass:
      "bg-[#fef3c7] text-[#9a5708] border border-[#d97706]/22 dark:bg-[#d97706]/22 dark:text-[#fcd34d] dark:border-[#fbbf24]/30",
    barGradient: "from-[#d97706] to-[#fbbf24]",
  },
  "Gastronomía y Cultura Alimentaria": {
    darkColor: "#fb923c",
    badgeClass:
      "bg-[#ffedd5] text-[#9a3412] border border-[#c2410c]/20 dark:bg-[#c2410c]/25 dark:text-[#fdba74] dark:border-[#fb923c]/30",
    barGradient: "from-[#c2410c] to-[#fb923c]",
  },
  "Diseño e Indumentaria": {
    darkColor: "#c084fc",
    badgeClass:
      "bg-[#f3e8ff] text-[#7e22ce] border border-[#9333ea]/20 dark:bg-[#9333ea]/24 dark:text-[#d8b4fe] dark:border-[#c084fc]/30",
    barGradient: "from-[#9333ea] to-[#c084fc]",
  },
  "Diseño y Arte Aplicado": {
    darkColor: "#c084fc",
    badgeClass:
      "bg-[#f3e8ff] text-[#7e22ce] border border-[#9333ea]/20 dark:bg-[#9333ea]/24 dark:text-[#d8b4fe] dark:border-[#c084fc]/30",
    barGradient: "from-[#9333ea] to-[#c084fc]",
  },
  "Turismo y Servicios": {
    darkColor: "#38bdf8",
    badgeClass:
      "bg-[#e0f2fe] text-[#0369a1] border border-[#0284c7]/20 dark:bg-[#0284c7]/24 dark:text-[#7dd3fc] dark:border-[#38bdf8]/30",
    barGradient: "from-[#0284c7] to-[#38bdf8]",
  },
  "Gastronomía, Turismo y Patrimonio": {
    darkColor: "#38bdf8",
    badgeClass:
      "bg-[#e0f2fe] text-[#0369a1] border border-[#0284c7]/20 dark:bg-[#0284c7]/24 dark:text-[#7dd3fc] dark:border-[#38bdf8]/30",
    barGradient: "from-[#0284c7] to-[#38bdf8]",
  },
};

const DEFAULT_VISUAL: Omit<AreaVisualTokens, "icon" | "color"> = {
  darkColor: "#60a5fa",
  badgeClass:
    "bg-[#dff3ff] text-[#0f4c81] border border-[#1976b7]/20 dark:bg-[#1976b7]/24 dark:text-[#93c5fd] dark:border-[#60a5fa]/30",
  barGradient: "from-[#0F2B5B] to-[#3B82F6]",
};

export function getAreaVisuals(area: string): AreaVisualTokens {
  const base = getAreaMeta(area);
  const ext = AREA_VISUAL_MAP[area] ?? DEFAULT_VISUAL;
  return {
    icon: base.icon,
    color: base.color,
    ...ext,
  };
}

export function getChartColorForArea(area: string, isDark: boolean): string {
  const visuals = getAreaVisuals(area);
  return isDark ? visuals.darkColor : visuals.color;
}
