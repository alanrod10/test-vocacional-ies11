import React, { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import {
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
} from "recharts";
import {
  BarChart3,
  ChevronDown,
  Download,
  FileSpreadsheet,
  RotateCcw,
  ShieldCheck,
  Users,
  HeartPulse,
  Sparkles,
  Award,
  LogOut,
  ArrowLeft,
  Loader2,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { HISTORICAL_ARCHIVE } from "@shared/archive";
import { InstitutionalFooter } from "@/components/InstitutionalFooter";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useTheme } from "@/contexts/ThemeContext";
import { getChartColorForArea } from "@/lib/areaVisuals";

function splitName(name: string) {
  return name.replace(/^TS en /, "");
}

function saveCsvFile(data: { content: string; filename: string }) {
  const blob = new Blob([data.content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = data.filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default function AdminDashboard() {
  // Todos los hooks declarados al inicio absoluto antes de cualquier return condicional (Reglas de Hooks)
  const [, setLocation] = useLocation();
  const { theme } = useTheme();
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);

  const meQuery = trpc.adminAuth.me.useQuery();
  const logoutMutation = trpc.adminAuth.logout.useMutation({
    onSuccess: () => {
      toast.success("Sesión cerrada correctamente.");
      setLocation("/admin/login");
    },
  });

  const analytics = trpc.vocational.analytics.useQuery(undefined, {
    enabled: !!meQuery.data,
    refetchInterval: 30_000,
  });

  const exportCsv = trpc.vocational.exportCsv.useMutation();
  const createResetChallenge = trpc.vocational.createResetChallenge.useMutation();
  const resetResults = trpc.vocational.reset.useMutation({
    onSuccess: (data) => {
      toast.success(`Métricas reiniciadas. Registros eliminados: ${data.deleted}.`);
      analytics.refetch();
    },
    onError: (err) => {
      toast.error(err.message || "No se pudieron reiniciar las métricas.");
    },
  });

  const deleteAssessment = trpc.vocational.deleteAssessment.useMutation({
    onSuccess: (data) => {
      toast.success(`Evaluación #${data.id} eliminada correctamente.`);
      analytics.refetch();
    },
    onError: (err) => {
      toast.error(err.message || "No se pudo eliminar la evaluación.");
    },
  });

  // Redirigir al login mediante efecto (nunca mutando estado de navegación durante el render)
  useEffect(() => {
    if (!meQuery.isLoading && !meQuery.data) {
      setLocation("/admin/login");
    }
  }, [meQuery.isLoading, meQuery.data, setLocation]);

  if (meQuery.isLoading) {
    return (
      <div className="ies-canvas flex min-h-screen items-center justify-center px-4">
        <div className="ies-card flex items-center gap-3 rounded-2xl px-5 py-3.5 text-[#1D4ED8] dark:text-sky-400">
          <Loader2 className="animate-spin" size={22} />
          <span className="font-display text-sm font-bold">Verificando credenciales…</span>
        </div>
      </div>
    );
  }

  if (!meQuery.data) {
    return null;
  }

  const isDark = theme === "dark";
  const currentUser = meQuery.data;
  const isAdmin = currentUser.role === "admin";

  const tooltipContentStyle: React.CSSProperties = {
    borderRadius: 14,
    border: "1px solid var(--chart-tooltip-border)",
    backgroundColor: "var(--chart-tooltip-bg)",
    color: "var(--chart-tooltip-text)",
    boxShadow: isDark
      ? "0 18px 38px rgba(0, 0, 0, 0.65)"
      : "0 12px 28px rgba(15, 43, 91, 0.14)",
    fontSize: 12,
    fontWeight: 700,
  };

  const tooltipItemStyle: React.CSSProperties = {
    color: "var(--chart-tooltip-text)",
    fontWeight: 700,
  };

  const tooltipLabelStyle: React.CSSProperties = {
    color: "var(--chart-tooltip-text)",
    fontWeight: 800,
    marginBottom: 4,
  };

  const handleExport = async (table: "evaluations" | "affinities" | "responses" = "evaluations") => {
    if (!isAdmin) {
      toast.error("La exportación requiere rol de administrador.");
      return;
    }
    try {
      const data = await exportCsv.mutateAsync({ table });
      saveCsvFile(data);
      const labels: Record<string, string> = {
        evaluations: "FactEvaluaciones (Evaluaciones)",
        affinities: "FactAfinidades (Afinidades)",
        responses: "FactRespuestas (Respuestas)",
      };
      toast.success(`${labels[table] ?? "Tabla"} descargada exitosamente.`);
    } catch (err: any) {
      toast.error(err?.message || "No se pudo generar la exportación.");
    }
  };

  const handleExportAll = async () => {
    if (!isAdmin) {
      toast.error("La exportación requiere rol de administrador.");
      return;
    }
    try {
      toast.info("Generando tablas dimensionales para Power BI…");
      const ev = await exportCsv.mutateAsync({ table: "evaluations" });
      saveCsvFile(ev);
      const af = await exportCsv.mutateAsync({ table: "affinities" });
      saveCsvFile(af);
      const re = await exportCsv.mutateAsync({ table: "responses" });
      saveCsvFile(re);
      toast.success("Las 3 tablas dimensionales fueron descargadas exitosamente.");
    } catch (err: any) {
      toast.error(err?.message || "No se pudo generar la exportación por lote.");
    }
  };

  const handleReset = async () => {
    if (!isAdmin) {
      toast.error("El reinicio requiere rol de administrador.");
      return;
    }
    if (HISTORICAL_ARCHIVE.enabled) {
      toast.error("El reinicio está bloqueado en modo histórico.");
      return;
    }

    const firstConfirm = window.confirm(
      "Primera confirmación: ¿confirmás el reinicio de TODOS los resultados acumulados? A continuación se descargará una copia de respaldo obligatoria."
    );
    if (!firstConfirm) return;

    try {
      // 1. Descargar copia de respaldo obligatoria
      toast.info("Descargando copia de respaldo obligatoria antes de reiniciar…");
      const backup = await exportCsv.mutateAsync({ table: "evaluations" });
      saveCsvFile(backup);
      toast.success("Copia de respaldo descargada.");

      // 2. Generar challenge de reinicio
      const { challenge } = await createResetChallenge.mutateAsync();

      // 3. Segunda confirmación definitiva
      const secondConfirm = window.confirm(
        "Segunda confirmación: la copia de respaldo ya se descargó. ¿Confirmás la eliminación permanente de todas las evaluaciones registradas?"
      );
      if (secondConfirm) {
        await resetResults.mutateAsync({
          challenge,
          backupReceipt: backup.backupReceipt,
        });
      }
    } catch (err: any) {
      toast.error(err?.message || "Error durante el proceso de reinicio.");
    }
  };

  const handleDeleteIndividual = async () => {
    if (!isAdmin) {
      toast.error("El borrado requiere rol de administrador.");
      return;
    }
    if (HISTORICAL_ARCHIVE.enabled) {
      toast.error("El borrado individual está bloqueado en modo histórico.");
      return;
    }
    const idInput = window.prompt(
      "Ingresá el ID numérico de la evaluación a suprimir (derecho al olvido / privacidad):"
    );
    if (!idInput) return;
    const id = parseInt(idInput.trim(), 10);
    if (!id || isNaN(id) || id <= 0) {
      toast.error("El ID ingresado no es válido.");
      return;
    }
    const confirmed = window.confirm(
      `¿Confirmás la eliminación permanente e irreversible de la evaluación #${id}?`
    );
    if (confirmed) {
      deleteAssessment.mutate({ id });
    }
  };

  const analyticsView = analytics.data;
  const ranking = analyticsView?.ranking ?? [];
  const areaData = analyticsView?.areaDistribution ?? [];
  const hasSafeDemographicSample = (analyticsView?.total ?? 0) >= 5;
  const ageData = hasSafeDemographicSample ? analyticsView?.ageDistribution ?? [] : [];
  const sexData = hasSafeDemographicSample ? analyticsView?.sexDistribution ?? [] : [];
  const localityData = hasSafeDemographicSample ? analyticsView?.localityDistribution ?? [] : [];
  const educationData = hasSafeDemographicSample ? analyticsView?.educationDistribution ?? [] : [];
  const topProgram = analyticsView?.topProgram;
  const visibleRanking = ranking.map((item: { program: string; count: number }) => ({
    ...item,
    short: splitName(item.program),
  }));
  const displayTop = topProgram?.count ? splitName(topProgram.program) : "Aún sin datos";

  return (
    <div className="ies-canvas flex min-h-screen flex-col text-[#0B1B3A] dark:text-slate-100">
      {/* Header Administrativo */}
      <header className="ies-header sticky top-0 z-30">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <img
              src="/logo-ies11-jujuy.jpg"
              alt="IES N.° 11 Jujuy"
              className="h-11 w-11 rounded-2xl border-2 border-[#38bdf8]/80 object-cover shadow-[0_4px_14px_rgba(15,43,91,0.18)] ring-2 ring-sky-400/15 sm:h-12 sm:w-12"
            />
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#1D4ED8] dark:text-sky-400 sm:text-[11px]">
                Panel de coordinación e investigación
              </p>
              <h1 className="font-display text-base font-black tracking-tight text-[#0B1B3A] dark:text-slate-100 sm:text-lg">
                IES N.° 11 · Jujuy
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="ies-surface-subtle hidden rounded-xl px-3.5 py-1.5 text-xs font-bold text-[#0F2B5B] dark:text-slate-200 sm:flex sm:items-center sm:gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>{currentUser.username}</span>
              <span className="rounded-md bg-[#0F2B5B] px-1.5 py-0.5 text-[10px] uppercase text-white dark:bg-[#2563EB]">
                {currentUser.role === "admin" ? "Admin" : "Visualizador"}
              </span>
            </div>

            <button
              onClick={() => setLocation("/")}
              aria-label="Ir al test público"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/90 px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-[#1D4ED8]/40 hover:bg-[#F2F7FF] hover:text-[#0B1B3A] dark:border-slate-700/70 dark:bg-[#101D36]/90 dark:text-slate-300 dark:hover:border-sky-400/50 dark:hover:bg-[#152544] dark:hover:text-white"
            >
              <ArrowLeft size={14} /> <span className="hidden sm:inline">Ir al test público</span>
            </button>

            <button
              onClick={() => logoutMutation.mutate()}
              disabled={logoutMutation.isPending}
              aria-label="Cerrar sesión"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-200/80 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition hover:bg-red-100 dark:border-red-400/25 dark:bg-red-500/15 dark:text-red-300 dark:hover:bg-red-500/25"
            >
              <LogOut size={14} /> <span className="hidden sm:inline">Cerrar sesión</span>
            </button>

            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Contenido Principal */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#1D4ED8]/20 bg-[#EAF2FF] px-3 py-1.5 text-xs font-extrabold uppercase tracking-[0.12em] text-[#1D4ED8] dark:border-sky-400/25 dark:bg-sky-500/15 dark:text-sky-300">
              <BarChart3 size={14} />
              {HISTORICAL_ARCHIVE.enabled
                ? "Archivo histórico"
                : `En vivo${analytics.isFetching ? " · Actualizando" : ""}`}
            </p>
            <h2 className="font-display text-3xl font-black tracking-[-0.045em] text-[#0B1B3A] dark:text-slate-100 sm:text-5xl">
              Métricas y estadísticas
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Resultados agrupados de evaluaciones vocacionales del IES N.° 11.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {isAdmin ? (
              <>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsExportMenuOpen((prev) => !prev)}
                    disabled={exportCsv.isPending}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#1D4ED8]/25 bg-white px-4 py-2.5 font-display text-sm font-extrabold text-[#1D4ED8] shadow-xs transition hover:border-[#1D4ED8]/50 hover:bg-[#F2F7FF] disabled:opacity-60 dark:border-sky-400/30 dark:bg-[#0D172B] dark:text-sky-300 dark:hover:border-sky-400/60 dark:hover:bg-[#152544]"
                    aria-expanded={isExportMenuOpen}
                    aria-haspopup="true"
                  >
                    <Download size={17} />
                    {exportCsv.isPending ? "Preparando CSV…" : "Exportar Power BI"}
                    <ChevronDown
                      size={16}
                      className={`transition-transform duration-200 ${
                        isExportMenuOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {isExportMenuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setIsExportMenuOpen(false)}
                      />
                      <div className="ies-card absolute right-0 top-full z-20 mt-2 w-72 rounded-2xl p-2 shadow-2xl">
                        <div className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Tablas dimensionales (Power BI)
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setIsExportMenuOpen(false);
                            handleExport("evaluations");
                          }}
                          className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left text-xs transition hover:bg-[#F2F7FF] dark:hover:bg-[#152544]"
                        >
                          <FileSpreadsheet size={16} className="mt-0.5 shrink-0 text-[#1D4ED8] dark:text-sky-400" />
                          <div>
                            <div className="font-bold text-[#0B1B3A] dark:text-slate-100">FactEvaluaciones</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              Perfil demográfico, resultado y fechas
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsExportMenuOpen(false);
                            handleExport("affinities");
                          }}
                          className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left text-xs transition hover:bg-[#F2F7FF] dark:hover:bg-[#152544]"
                        >
                          <FileSpreadsheet size={16} className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          <div>
                            <div className="font-bold text-[#0B1B3A] dark:text-slate-100">FactAfinidades</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              Puntajes por carrera, posiciones y empates
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsExportMenuOpen(false);
                            handleExport("responses");
                          }}
                          className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left text-xs transition hover:bg-[#F2F7FF] dark:hover:bg-[#152544]"
                        >
                          <FileSpreadsheet size={16} className="mt-0.5 shrink-0 text-amber-500 dark:text-amber-400" />
                          <div>
                            <div className="font-bold text-[#0B1B3A] dark:text-slate-100">FactRespuestas</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              Respuestas ítem por ítem y opciones
                            </div>
                          </div>
                        </button>
                        <div className="my-1.5 border-t border-slate-200/80 dark:border-slate-700/60" />
                        <button
                          type="button"
                          onClick={() => {
                            setIsExportMenuOpen(false);
                            handleExportAll();
                          }}
                          className="ies-btn-primary flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-center text-xs font-bold"
                        >
                          <Download size={14} />
                          Descargar las 3 tablas (Lote Power BI)
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {!HISTORICAL_ARCHIVE.enabled && (
                  <>
                    <button
                      onClick={handleDeleteIndividual}
                      disabled={deleteAssessment.isPending}
                      title="Eliminar una evaluación específica por derecho al olvido / privacidad"
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-red-300/80 bg-white px-4 py-2.5 font-display text-sm font-extrabold text-red-600 shadow-xs transition hover:bg-red-50 disabled:opacity-50 dark:border-red-400/30 dark:bg-[#0D172B] dark:text-red-400 dark:hover:bg-red-500/15"
                    >
                      <Trash2 size={17} />
                      {deleteAssessment.isPending ? "Eliminando…" : "Borrar por ID"}
                    </button>

                    <button
                      onClick={handleReset}
                      disabled={resetResults.isPending || createResetChallenge.isPending}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-red-400/90 bg-white px-4 py-2.5 font-display text-sm font-extrabold text-red-600 shadow-xs transition hover:bg-red-50 disabled:opacity-50 dark:border-red-400/45 dark:bg-[#0D172B] dark:text-red-400 dark:hover:bg-red-500/15"
                    >
                      <RotateCcw size={17} />
                      {resetResults.isPending ? "Reiniciando…" : "Reiniciar métricas"}
                    </button>
                  </>
                )}
              </>
            ) : (
              <div className="inline-flex items-center gap-2 rounded-xl border border-amber-300/70 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-800 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-300">
                <ShieldAlert size={16} /> Modo solo lectura (rol visualizador)
              </div>
            )}
          </div>
        </div>

        {analytics.isLoading ? (
          <div className="grid gap-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map((item) => (
                <div
                  className="ies-card h-36 animate-pulse rounded-[1.5rem]"
                  key={item}
                />
              ))}
            </div>
            <div className="ies-card h-80 animate-pulse rounded-[1.65rem]" />
          </div>
        ) : (
          <>
            {/* Indicador de Catálogo Oficial */}
            <div className="ies-card mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#EAF2FF] text-[#1D4ED8] dark:bg-sky-500/15 dark:text-sky-300">
                  <Sparkles size={20} />
                </span>
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.14em] text-[#1D4ED8] dark:text-sky-400">
                    Oferta Educativa 2027 · IES N.° 11
                  </p>
                  <p className="mt-0.5 font-display text-base font-extrabold text-[#0B1B3A] dark:text-slate-100">
                    13 Tecnicaturas Superiores · Oferta Educativa 2027
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-50 px-3.5 py-1.5 text-xs font-black text-emerald-800 dark:border-emerald-400/25 dark:bg-emerald-500/15 dark:text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                6 áreas oficiales · Gestión estatal
              </span>
            </div>

            {/* Tarjetas KPI */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <KpiCard
                label="Evaluaciones completadas"
                value={analyticsView?.total ?? 0}
                icon={<Users size={20} />}
                tone="coral"
              />
              <KpiCard
                label="Frecuencia de empates"
                value={
                  analyticsView?.total
                    ? `${(analyticsView as any)?.tieRate ?? 0}% (${(analyticsView as any)?.tieCount ?? 0})`
                    : "—"
                }
                icon={<Award size={20} />}
                tone="blue"
              />
              <KpiCard
                label="Edad promedio"
                value={hasSafeDemographicSample ? `${analyticsView?.averageAge} años` : "—"}
                icon={<HeartPulse size={20} />}
                tone="blue"
              />
              <KpiCard
                label="Tecnicatura más afín"
                value={displayTop}
                icon={<Sparkles size={20} />}
                tone="green"
                small
              />
            </div>

            {/* Ranking y Distribución por Áreas */}
            {!analyticsView?.total ? (
              <div className="ies-card mt-6 rounded-[2rem] border-dashed p-12 text-center">
                <Users size={32} className="mx-auto text-[#1D4ED8] dark:text-sky-400" />
                <h3 className="mt-3 font-display text-xl font-extrabold text-[#0B1B3A] dark:text-slate-100">
                  Aún no se registran evaluaciones
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Los indicadores se actualizarán automáticamente a medida que se completen evaluaciones.
                </p>
              </div>
            ) : (
              <div className="mt-6 grid gap-6 lg:grid-cols-[1.45fr_0.9fr]">
                {/* Ranking de Carreras */}
                <div className="ies-card rounded-[1.65rem] p-6">
                  <h3 className="font-display text-xl font-extrabold text-[#0B1B3A] dark:text-slate-100">
                    Ranking de las 13 Tecnicaturas Superiores
                  </h3>
                  <p className="mb-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Frecuencia de primera afinidad por tecnicatura (Oferta Educativa 2027)
                  </p>
                  <div className="h-[560px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={visibleRanking}
                        layout="vertical"
                        margin={{ left: 4, right: 20, top: 10, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          horizontal={false}
                          stroke="var(--chart-grid)"
                        />
                        <XAxis
                          type="number"
                          allowDecimals={false}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 11, fontWeight: 600, fill: "var(--chart-axis)" }}
                        />
                        <YAxis
                          type="category"
                          dataKey="short"
                          width={150}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 11, fontWeight: 700, fill: "var(--chart-axis)" }}
                        />
                        <Tooltip
                          cursor={{ fill: "var(--chart-cursor)" }}
                          contentStyle={tooltipContentStyle}
                          itemStyle={tooltipItemStyle}
                          labelStyle={tooltipLabelStyle}
                        />
                        <Bar dataKey="count" name="Evaluaciones" radius={[0, 8, 8, 0]} fill="#1D4ED8">
                          {visibleRanking.map((item: any) => (
                            <Cell
                              key={item.program}
                              fill={getChartColorForArea(item.area, isDark)}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Gráficos Secundarios */}
                <div className="grid gap-6">
                  {/* Áreas Vocacionales */}
                  <div className="ies-card rounded-[1.65rem] p-6">
                    <h3 className="font-display text-lg font-extrabold text-[#0B1B3A] dark:text-slate-100">
                      Distribución por área oficial (2027)
                    </h3>
                    <p className="mb-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Distribución por área oficial del conocimiento
                    </p>
                    <div className="h-[220px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={areaData}
                            dataKey="value"
                            nameKey="label"
                            innerRadius={55}
                            outerRadius={85}
                            paddingAngle={4}
                            stroke="none"
                          >
                            {areaData.map((item: any) => (
                              <Cell
                                key={item.label}
                                fill={getChartColorForArea(item.label, isDark)}
                              />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={tooltipContentStyle}
                            itemStyle={tooltipItemStyle}
                            labelStyle={tooltipLabelStyle}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="grid gap-1.5 pt-2">
                      {areaData.map((item: any) => (
                        <div
                          className="flex items-center justify-between text-xs font-bold"
                          key={item.label}
                        >
                          <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                            <i
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{
                                background: getChartColorForArea(item.label, isDark),
                              }}
                            />
                            {item.label}
                          </span>
                          <span className="text-[#0B1B3A] dark:text-slate-100">{item.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Demográficos */}
                  <div className="ies-card rounded-[1.65rem] p-6">
                    <h3 className="font-display text-lg font-extrabold text-[#0B1B3A] dark:text-slate-100">
                      Grupos de edad
                    </h3>
                    <p className="mb-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {hasSafeDemographicSample
                        ? "Distribución por rangos etarios (categorías con menos de 3 casos agrupadas por privacidad)"
                        : "Se habilita a partir de 5 evaluaciones para resguardar el anonimato."}
                    </p>
                    <SimpleBarsList
                      data={ageData}
                      colors={
                        isDark
                          ? ["#2dd4bf", "#60a5fa", "#fbbf24", "#fb923c"]
                          : ["#0e8a7d", "#1d4ed8", "#d97706", "#c2410c"]
                      }
                    />
                  </div>

                  <div className="ies-card rounded-[1.65rem] p-6">
                    <h3 className="font-display text-lg font-extrabold text-[#0B1B3A] dark:text-slate-100">
                      Sexo
                    </h3>
                    <p className="mb-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {hasSafeDemographicSample
                        ? "Distribución declarada (categorías con menos de 3 casos agrupadas por privacidad)"
                        : "Se habilita a partir de 5 evaluaciones para resguardar el anonimato."}
                    </p>
                    <SimpleBarsList
                      data={sexData}
                      colors={
                        isDark
                          ? ["#60a5fa", "#2dd4bf", "#fbbf24"]
                          : ["#2563eb", "#0e8a7d", "#d97706"]
                      }
                    />
                  </div>

                  <div className="ies-card rounded-[1.65rem] p-6">
                    <h3 className="font-display text-lg font-extrabold text-[#0B1B3A] dark:text-slate-100">
                      Situación educativa
                    </h3>
                    <p className="mb-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {hasSafeDemographicSample
                        ? "Contexto educativo declarado (categorías con menos de 3 casos agrupadas por privacidad)"
                        : "Se habilita a partir de 5 evaluaciones para resguardar el anonimato."}
                    </p>
                    <SimpleBarsList
                      data={educationData}
                      colors={
                        isDark
                          ? ["#60a5fa", "#2dd4bf", "#fbbf24", "#fb923c"]
                          : ["#2563eb", "#0e8a7d", "#d97706", "#c2410c"]
                      }
                    />
                  </div>

                  <div className="ies-card rounded-[1.65rem] p-6">
                    <h3 className="font-display text-lg font-extrabold text-[#0B1B3A] dark:text-slate-100">
                      Localidad de origen
                    </h3>
                    <p className="mb-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {hasSafeDemographicSample
                        ? "Distribución geográfica (categorías con menos de 3 casos agrupadas por privacidad)"
                        : "Se habilita a partir de 5 evaluaciones para resguardar el anonimato."}
                    </p>
                    <SimpleBarsList
                      data={localityData}
                      colors={
                        isDark
                          ? ["#60a5fa", "#38bdf8", "#2dd4bf", "#fbbf24"]
                          : ["#1d4ed8", "#0284c7", "#0e8a7d", "#d97706"]
                      }
                    />
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>
      <InstitutionalFooter />
    </div>
  );
}

function KpiCard({
  label,
  value,
  icon,
  tone,
  small = false,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  tone: "coral" | "blue" | "green";
  small?: boolean;
}) {
  const color =
    tone === "coral"
      ? "bg-[#EAF2FF] text-[#1D4ED8] dark:bg-sky-500/18 dark:text-sky-300"
      : tone === "blue"
      ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/18 dark:text-indigo-300"
      : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/18 dark:text-emerald-300";
  return (
    <div className="ies-card-interactive rounded-[1.5rem] p-5">
      <div className={`mb-4 grid h-10 w-10 place-items-center rounded-xl ${color}`}>{icon}</div>
      <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p
        className={`mt-1 font-display font-black tracking-[-0.04em] text-[#0B1B3A] dark:text-slate-100 ${
          small ? "text-xl leading-tight" : "text-3xl"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function SimpleBarsList({
  data,
  colors,
}: {
  data: { label: string; value: number }[];
  colors: string[];
}) {
  if (!data.length) {
    return (
      <div className="ies-surface-subtle flex min-h-16 items-center gap-2 rounded-xl px-3 text-xs text-slate-600 dark:text-slate-400">
        <ShieldCheck className="shrink-0 text-[#1D4ED8] dark:text-sky-400" size={16} />
        Datos no disponibles aún.
      </div>
    );
  }
  const max = Math.max(...data.map((item) => item.value), 1);
  return (
    <div className="space-y-3 pt-1">
      {data.map((item, index) => (
        <div key={item.label}>
          <div className="mb-1 flex justify-between text-xs font-bold">
            <span className="text-slate-600 dark:text-slate-300">{item.label}</span>
            <span className="text-[#0B1B3A] dark:text-slate-100">{item.value}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-200/80 dark:bg-[#152544]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                background: colors[index % colors.length],
                width: `${(item.value / max) * 100}%`,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
