import type { IncomingHttpHeaders } from "node:http";

export type OriginAwareRequest = {
  headers: IncomingHttpHeaders;
  protocol?: string;
  get?: (name: string) => string | undefined;
};

export function normalizeOrigin(value: string): string {
  return value.trim().replace(/\/+$/, "");
}

export function getConfiguredAllowedOrigins(): string[] {
  const configured = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(",")
    : [process.env.APP_URL ?? "https://testvocacional.ies11.edu.ar"];

  const extras: string[] = [];
  if (process.env.APP_URL) {
    extras.push(process.env.APP_URL);
  }
  if (process.env.VERCEL_URL) {
    const cleanVercel = process.env.VERCEL_URL.trim().replace(/^https?:\/\//, "");
    if (cleanVercel) extras.push(`https://${cleanVercel}`);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    const cleanProdVercel = process.env.VERCEL_PROJECT_PRODUCTION_URL.trim().replace(/^https?:\/\//, "");
    if (cleanProdVercel) extras.push(`https://${cleanProdVercel}`);
  }

  return Array.from(
    new Set(
      [...configured, ...extras]
        .map(normalizeOrigin)
        .filter((item) => item.length > 0)
    )
  );
}

function firstHeaderValue(header: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(header) ? header[0] : header;
  return raw?.split(",")[0]?.trim() || undefined;
}

export function resolveRequestPublicOrigin(req: OriginAwareRequest): {
  proto: string;
  host: string | undefined;
  origin: string | undefined;
} {
  const proto =
    firstHeaderValue(req.headers["x-forwarded-proto"]) ||
    req.protocol ||
    "https";

  const host =
    firstHeaderValue(req.headers["x-forwarded-host"]) ||
    firstHeaderValue(req.headers["host"]) ||
    (typeof req.get === "function" ? req.get("host") : undefined);

  return {
    proto,
    host,
    origin: host ? normalizeOrigin(`${proto}://${host}`) : undefined,
  };
}

export function isAllowedRequestOrigin(
  originHeader: string | undefined,
  req: OriginAwareRequest
): boolean {
  if (!originHeader) {
    return true;
  }

  const normalizedOrigin = normalizeOrigin(originHeader);

  if (process.env.NODE_ENV === "development") {
    if (
      /^http:\/\/localhost(:\d+)?$/.test(normalizedOrigin) ||
      /^http:\/\/127\.0\.0\.1(:\d+)?$/.test(normalizedOrigin)
    ) {
      return true;
    }
  }

  const allowedOrigins = getConfiguredAllowedOrigins();
  if (allowedOrigins.includes(normalizedOrigin)) {
    return true;
  }

  // Aceptar automáticamente peticiones same-origin comparando contra el host real detrás de proxy HTTPS
  const { proto, host, origin: sameOrigin } = resolveRequestPublicOrigin(req);
  if (sameOrigin && normalizedOrigin.toLowerCase() === sameOrigin.toLowerCase()) {
    return true;
  }

  if (host) {
    try {
      const parsed = new URL(normalizedOrigin);
      if (
        parsed.host.toLowerCase() === host.toLowerCase() &&
        (parsed.protocol === `${proto}:` || parsed.protocol === "https:")
      ) {
        return true;
      }
    } catch {
      return false;
    }
  }

  return false;
}
