import "dotenv/config";
import type { IncomingMessage, ServerResponse } from "node:http";
import { nodeHTTPRequestHandler } from "@trpc/server/adapters/node-http";
import { appRouter } from "../../server/routers.js";
import { createContext } from "../../server/_core/context.js";
import { isAllowedRequestOrigin, resolveRequestPublicOrigin } from "../../server/_core/corsOrigin.js";
import { validateEnvironmentSecrets } from "../../server/_core/env.js";
import { ensureInitialAdminSeeded } from "../../server/db.js";

type VercelNodeRequest = IncomingMessage & {
  query?: Record<string, string | string[] | undefined>;
  protocol?: string;
  ip?: string;
  get?: (headerName: string) => string | undefined;
};

function extractTrpcPath(req: VercelNodeRequest): string {
  const rawUrl = req.url || "";
  const pathname = rawUrl.split("?")[0] || "";
  const prefix = "/api/trpc/";

  if (pathname.startsWith(prefix)) {
    return decodeURIComponent(pathname.slice(prefix.length)).replace(/^\/+/, "");
  }

  const queryParam = req.query?.trpc;
  if (Array.isArray(queryParam)) {
    return queryParam.join("/");
  }
  if (typeof queryParam === "string" && queryParam.length > 0) {
    return queryParam;
  }

  return pathname.replace(/^\/+/, "");
}

export default async function handler(req: VercelNodeRequest, res: ServerResponse) {
  validateEnvironmentSecrets();

  // Cabeceras básicas de endurecimiento equivalentes a Helmet en el endpoint Serverless
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");

  // Completar helpers compatibles con Express sobre IncomingMessage detrás del proxy de Vercel
  const { proto } = resolveRequestPublicOrigin(req);
  if (!req.protocol) {
    req.protocol = proto;
  }
  if (typeof req.get !== "function") {
    req.get = (headerName: string) => {
      const value = req.headers[headerName.toLowerCase()];
      return Array.isArray(value) ? value[0] : value;
    };
  }

  // Control estricto de CORS con soporte automático para same-origin y dominios normalizados
  const origin = req.headers.origin;
  if (origin) {
    if (!isAllowedRequestOrigin(origin, req)) {
      res.statusCode = 403;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ error: "Acceso bloqueado por política de CORS" }));
      return;
    }
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, x-trpc-source");
  }

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }

  const trpcPath = extractTrpcPath(req);

  // Sembrado perezoso memoizado con reintento cuando se interactúa con rutas administrativas
  if (trpcPath.includes("adminAuth")) {
    await ensureInitialAdminSeeded();
  }

  await nodeHTTPRequestHandler({
    router: appRouter,
    createContext: (opts) => createContext(opts as any),
    req,
    res,
    path: trpcPath,
    maxBodySize: 1024 * 1024,
  });
}
