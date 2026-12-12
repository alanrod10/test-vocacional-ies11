import React, { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Lock, User, ShieldCheck, ArrowLeft, Loader2 } from "lucide-react";
import { InstitutionalFooter } from "@/components/InstitutionalFooter";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function AdminLogin() {
  const [, setLocation] = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const utils = trpc.useUtils();

  const meQuery = trpc.adminAuth.me.useQuery();
  const loginMutation = trpc.adminAuth.login.useMutation({
    onSuccess: async (data) => {
      toast.success(
        `Sesión iniciada: ${data.user.username} (${data.user.role === "admin" ? "administrador" : "visualizador"}).`
      );
      await utils.adminAuth.me.invalidate();
      setLocation("/admin");
    },
    onError: (err) => {
      toast.error(err.message || "Credenciales incorrectas.");
    },
  });

  // Si ya tiene sesión activa, redirigir directo al dashboard fuera de la fase de render
  useEffect(() => {
    if (meQuery.data) {
      setLocation("/admin");
    }
  }, [meQuery.data, setLocation]);

  if (meQuery.data) {
    return null;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      toast.error("Completá el usuario y la contraseña para continuar.");
      return;
    }
    loginMutation.mutate({ username: username.trim(), password });
  };

  return (
    <div className="ies-canvas flex min-h-screen flex-col text-[#0B1B3A] dark:text-slate-100">
      <header className="ies-header sticky top-0 z-30">
        <div className="mx-auto flex h-[68px] max-w-5xl items-center justify-between px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setLocation("/")}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-2.5 text-xs font-extrabold text-slate-600 transition hover:bg-slate-100 hover:text-[#0B1B3A] dark:text-slate-300 dark:hover:bg-[#152544] dark:hover:text-white"
          >
            <ArrowLeft size={15} /> Volver al test público
          </button>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex flex-1 flex-col justify-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="text-center">
            <img
              src="/logo-ies11-jujuy.jpg"
              alt="IES N.° 11 Jujuy"
              className="mx-auto h-16 w-16 rounded-2xl border-2 border-[#38bdf8]/80 object-cover shadow-[0_10px_28px_-8px_rgba(15,43,91,0.35)] ring-4 ring-sky-400/15 dark:shadow-[0_12px_30px_-8px_rgba(0,0,0,0.65)]"
            />
            <h1 className="mt-5 font-display text-3xl font-black tracking-tight text-[#0B1B3A] dark:text-slate-100">
              Panel de Coordinación
            </h1>
            <p className="mt-1 text-sm font-semibold text-[#1D4ED8] dark:text-sky-400">
              Instituto de Educación Superior N.° 11
            </p>
          </div>

          <div className="ies-card mt-8 rounded-3xl p-7 sm:p-9">
            <div className="ies-surface-subtle mb-6 flex items-center gap-2.5 rounded-2xl p-3.5 text-xs font-semibold text-[#0F2B5B] dark:text-sky-200">
              <ShieldCheck size={18} className="shrink-0 text-[#1D4ED8] dark:text-sky-400" />
              <span>Acceso exclusivo para perfiles autorizados de coordinación y consulta.</span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="username"
                  className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300"
                >
                  Usuario
                </label>
                <div className="relative mt-1.5">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#1D4ED8] dark:text-sky-400">
                    <User size={18} />
                  </span>
                  <input
                    id="username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Ej.: coord_ies11"
                    className="ies-input w-full rounded-xl py-3 pl-11 pr-4 text-sm font-bold outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300"
                >
                  Contraseña
                </label>
                <div className="relative mt-1.5">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#1D4ED8] dark:text-sky-400">
                    <Lock size={18} />
                  </span>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="ies-input w-full rounded-xl py-3 pl-11 pr-4 text-sm font-bold outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loginMutation.isPending}
                className="ies-btn-primary inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 font-display text-base font-extrabold disabled:opacity-50"
              >
                {loginMutation.isPending ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Iniciando sesión…
                  </>
                ) : (
                  "Ingresar al panel"
                )}
              </button>
            </form>

            <div className="mt-6 border-t border-slate-200/80 pt-5 text-center dark:border-slate-700/60">
              <button
                type="button"
                onClick={() => setLocation("/")}
                className="inline-flex min-h-[44px] items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-500 transition hover:text-[#1D4ED8] dark:text-slate-400 dark:hover:text-sky-300"
              >
                <ArrowLeft size={14} /> Volver al test público
              </button>
            </div>
          </div>
        </div>
      </main>

      <InstitutionalFooter />
    </div>
  );
}
