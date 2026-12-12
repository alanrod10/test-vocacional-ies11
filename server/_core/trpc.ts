import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { TrpcContext } from "./context.js";

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
});

export const router = t.router;
export const publicProcedure = t.procedure;

// Middleware para usuarios con rol de visualizador o superior (viewer o admin)
const requireViewer = t.middleware(async (opts) => {
  const { ctx, next } = opts;

  if (!ctx.adminUser) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Iniciá sesión en el panel de coordinación para continuar.",
    });
  }

  return next({
    ctx: {
      ...ctx,
      adminUser: ctx.adminUser,
    },
  });
});

// Middleware para acciones exclusivas de administradores (rol admin)
const requireAdmin = t.middleware(async (opts) => {
  const { ctx, next } = opts;

  if (!ctx.adminUser) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Iniciá sesión en el panel de coordinación para continuar.",
    });
  }

  if (ctx.adminUser.role !== "admin") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Esta acción requiere permisos de administrador.",
    });
  }

  return next({
    ctx: {
      ...ctx,
      adminUser: ctx.adminUser,
    },
  });
});

export const viewerProcedure = t.procedure.use(requireViewer);
export const adminProcedure = t.procedure.use(requireAdmin);
