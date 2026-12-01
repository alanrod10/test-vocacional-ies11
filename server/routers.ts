import { COOKIE_NAME } from "../shared/const.js";
import { getSessionCookieOptions } from "./_core/cookies.js";
import { systemRouter } from "./_core/systemRouter.js";
import { adminProcedure, publicProcedure, router, viewerProcedure } from "./_core/trpc.js";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { serialize as serializeCookie } from "cookie";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { TRPCError } from "@trpc/server";
import {
  buildVocationalCsv,
  createVocationalAssessment,
  deleteAllVocationalAssessments,
  deleteVocationalAssessment,
  ensureInitialAdminSeeded,
  exportDimensionalCsv,
  getAdminUserByUsername,
  getAggregatedAnalytics,
  getDb,
  listVocationalAssessments,
  recordVocationalAdminAction,
} from "./db.js";
import { safeDistributionRecord } from "./privacySuppression.js";
import { clearAdminCookie, setAdminCookie, signAdminToken } from "./_core/adminAuth.js";
import {
  CANDIDATE_V2_PROGRAM_NAMES,
  CATALOG_VERSION,
  ENGINE_VERSION,
  EXPO_CATALOG_VERSION,
  LEGACY_CATALOG_VERSION,
  LEGACY_NAME_ALIASES,
  LEGACY_PROGRAM_NAMES,
  LEGACY_PROGRAMS,
  PROGRAM_CATALOG,
  PROGRAM_NAMES,
  PROGRAMS,
  QUESTIONNAIRE_VERSION,
  QUESTIONS,
  RETIRED_PROGRAM,
  VALID_OPTION_IDS,
  getInterestProfile,
  hasScorableSignal,
  normalizeSelections,
  scoreSelections,
} from "../shared/vocational.js";
import { HISTORICAL_ARCHIVE, HISTORICAL_ARCHIVE_MESSAGE } from "../shared/archive.js";

export function categorizeAge(age?: number | null, ageGroup?: string | null): string {
  if (ageGroup && ["13-15", "16-18", "19-25", "26+"].includes(ageGroup)) {
    return ageGroup;
  }
  if (typeof age === "number" && !isNaN(age)) {
    if (age <= 15) return "13-15";
    if (age <= 18) return "16-18";
    if (age <= 25) return "19-25";
    return "26+";
  }
  return "16-18";
}

const validOptionSchema = z.enum(VALID_OPTION_IDS);

const strictSelectionsRecordSchema = z
  .record(z.string().max(64), z.string().max(64))
  .refine((raw) => Object.keys(raw).length <= 100, {
    message: "El formato de respuestas excede la cantidad máxima de campos permitidos.",
  })
  .transform((raw, ctx) => {
    const cleaned: Record<string, string> = {};
    for (const question of QUESTIONS) {
      const candidate = raw[question.id];
      if (candidate === undefined) {
        ctx.addIssue({
          code: "custom",
          message: `Falta la respuesta para la actividad ${question.id}.`,
        });
        return z.NEVER;
      }
      const parsedOption = validOptionSchema.safeParse(candidate);
      if (!parsedOption.success) {
        ctx.addIssue({
          code: "custom",
          message: `Valor de opción inválido para la actividad ${question.id}.`,
        });
        return z.NEVER;
      }
      cleaned[question.id] = parsedOption.data;
    }
    return cleaned;
  });

const assessmentInput = z.object({
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  age: z.number().int().min(13).max(99).optional(),
  ageGroup: z.enum(["13-15", "16-18", "19-25", "26+"]).optional(),
  sex: z.enum(["Femenino", "Masculino", "Otro / Prefiero no decir"]),
  studyIntent: z.string().trim().min(2).max(100).default("Explorar la oferta académica del IES N.° 11"),
  locality: z.string().trim().min(2).max(120),
  educationStatus: z.string().trim().min(2).max(100),
  dataConsent: z.boolean().refine((value) => value, "Necesitamos tu consentimiento para guardar el resultado."),
  selections: z.union([
    strictSelectionsRecordSchema,
    z.array(z.number().int().min(0).max(2)).length(QUESTIONS.length),
  ]),
}).refine((data) => data.age !== undefined || data.ageGroup !== undefined, {
  message: "Debés indicar tu edad o grupo de edad.",
});

const RESET_CHALLENGE_TTL_MS = 2 * 60 * 1000;
const ADMIN_ATTEMPT_WINDOW_MS = 15 * 60 * 1000;
const ADMIN_ATTEMPT_LIMIT = 5;
const BACKUP_RECEIPT_TTL_MS = 10 * 60 * 1000;
const SUBMIT_WINDOW_MS = 60 * 1000;
const SUBMIT_LIMIT_PER_IP = 60; // Compatible con NAT escolar (ej. un curso completo rindiendo en Wi-Fi institucional)

const adminAttempts = new Map<string, number[]>();
const submitAttempts = new Map<string, number[]>();

function clientKey(request: { headers?: Record<string, string | string[] | undefined>; socket?: { remoteAddress?: string }; ip?: string }) {
  const forwarded = request.headers?.["x-forwarded-for"];
  const forwardedValue = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  return forwardedValue?.split(",")[0]?.trim() || request.ip || request.socket?.remoteAddress || "unknown";
}

function enforceSubmitRateLimit(request: Parameters<typeof clientKey>[0], fallbackIp?: string) {
  const resolved = clientKey(request);
  const ip = resolved !== "unknown" ? resolved : (fallbackIp || "unknown");
  const now = Date.now();
  const recent = (submitAttempts.get(ip) ?? []).filter((timestamp) => now - timestamp < SUBMIT_WINDOW_MS);
  if (recent.length >= SUBMIT_LIMIT_PER_IP) {
    throw new TRPCError({
      code: "TOO_MANY_REQUESTS",
      message: "Se alcanzó el límite temporal de envíos desde esta red. Esperá unos segundos e intentá nuevamente.",
    });
  }
  recent.push(now);
  submitAttempts.set(ip, recent);

  if (submitAttempts.size > 2000) {
    submitAttempts.forEach((timestamps: number[], k: string) => {
      const active = timestamps.filter((timestamp) => now - timestamp < SUBMIT_WINDOW_MS);
      if (active.length === 0) submitAttempts.delete(k);
      else submitAttempts.set(k, active);
    });
  }
}

function enforceAdminRateLimit(request: Parameters<typeof clientKey>[0], action: string) {
  const key = `${action}:${clientKey(request)}`;
  const now = Date.now();
  const attempts = (adminAttempts.get(key) ?? []).filter((timestamp) => now - timestamp < ADMIN_ATTEMPT_WINDOW_MS);
  if (attempts.length >= ADMIN_ATTEMPT_LIMIT) throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Demasiados intentos. Esperá unos minutos antes de volver a intentar." });
  attempts.push(now);
  adminAttempts.set(key, attempts);
}

function clearAdminRateLimit(request: Parameters<typeof clientKey>[0], action: string) {
  adminAttempts.delete(`${action}:${clientKey(request)}`);
}

function requireAdminPasswordConfigured(): string {
  const password = process.env.ADMIN_ACTION_PASSWORD?.trim();
  if (!password) {
    throw new Error("[Seguridad] La variable de entorno ADMIN_ACTION_PASSWORD es obligatoria y no está configurada.");
  }
  return password;
}

function requireJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new Error("[Seguridad] La variable de entorno JWT_SECRET es obligatoria y no está configurada.");
  }
  return secret;
}

function hasValidAdminPassword(password: string) {
  const configuredPassword = requireAdminPasswordConfigured();
  const provided = Buffer.from(password);
  const expected = Buffer.from(configuredPassword);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

function requireAdminPassword(password: string) {
  if (!hasValidAdminPassword(password)) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "La contraseña de coordinación no es válida." });
  }
}

function requireOpenHistoricalArchive(action: "assessment" | "reset") {
  const blocked = action === "assessment" ? !HISTORICAL_ARCHIVE.allowNewAssessments : !HISTORICAL_ARCHIVE.allowReset;
  if (HISTORICAL_ARCHIVE.enabled && blocked) {
    throw new TRPCError({ code: "FORBIDDEN", message: HISTORICAL_ARCHIVE_MESSAGE });
  }
}

function createResetChallenge() {
  const payload = `${Date.now()}:${randomUUID()}`;
  const signature = createHmac("sha256", requireJwtSecret())
    .update(payload)
    .digest("base64url");
  return `${Buffer.from(payload).toString("base64url")}.${signature}`;
}

function isValidResetChallenge(challenge: string) {
  const [encodedPayload, signature, extra] = challenge.split(".");
  if (!encodedPayload || !signature || extra) return false;
  let payload = "";
  try {
    payload = Buffer.from(encodedPayload, "base64url").toString("utf8");
  } catch {
    return false;
  }
  const [issuedAtText, nonce, extraPayload] = payload.split(":");
  const issuedAt = Number(issuedAtText);
  if (!issuedAt || !nonce || extraPayload || !Number.isFinite(issuedAt) || Date.now() - issuedAt > RESET_CHALLENGE_TTL_MS || issuedAt > Date.now() + 10_000) return false;
  const expected = createHmac("sha256", requireJwtSecret()).update(payload).digest("base64url");
  const receivedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  return receivedBuffer.length === expectedBuffer.length && timingSafeEqual(receivedBuffer, expectedBuffer);
}

function createBackupReceipt(recordCount: number, table: string = "evaluations"): string {
  const payload = JSON.stringify({
    iat: Date.now(),
    cnt: recordCount,
    tbl: table,
    jti: randomUUID(),
  });
  const encodedPayload = Buffer.from(payload, "utf8").toString("base64url");
  const signature = createHmac("sha256", requireJwtSecret())
    .update(`backup:${encodedPayload}`)
    .digest("base64url");
  return `${encodedPayload}.${signature}`;
}

function verifyBackupReceipt(receipt: string): { recordCount: number; table: string } | null {
  const [encodedPayload, signature, extra] = receipt.split(".");
  if (!encodedPayload || !signature || extra) return null;
  const expected = createHmac("sha256", requireJwtSecret())
    .update(`backup:${encodedPayload}`)
    .digest("base64url");
  const receivedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (receivedBuffer.length !== expectedBuffer.length || !timingSafeEqual(receivedBuffer, expectedBuffer)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8")) as {
      iat?: unknown;
      cnt?: unknown;
      tbl?: unknown;
    };
    const issuedAt = Number(parsed.iat);
    const recordCount = Number(parsed.cnt);
    if (
      !Number.isFinite(issuedAt) ||
      !Number.isFinite(recordCount) ||
      recordCount < 0 ||
      Date.now() - issuedAt > BACKUP_RECEIPT_TTL_MS ||
      issuedAt > Date.now() + 10_000
    ) {
      return null;
    }
    return {
      recordCount,
      table: typeof parsed.tbl === "string" ? parsed.tbl : "evaluations",
    };
  } catch {
    return null;
  }
}

function calculateCatalogAnalytics(
  rows: Awaited<ReturnType<typeof listVocationalAssessments>>,
  programNames: string[],
  programs: Record<string, { area: string }>,
  _isConsolidated = false
) {
  const total = rows.length;
  const programCounts = Object.fromEntries(programNames.map((program) => [program, 0])) as Record<string, number>;
  const topThreeCounts = Object.fromEntries(programNames.map((program) => [program, { first: 0, second: 0, third: 0, count: 0 }])) as Record<string, { first: number; second: number; third: number; count: number }>;
  const areaCounts: Record<string, number> = {};
  const sexCounts: Record<string, number> = {};
  const ageGroups: Record<string, number> = { "<18": 0, "18–24": 0, "25–34": 0, "35+": 0 };
  const localityCounts: Record<string, number> = {};
  const educationCounts: Record<string, number> = {};
  const studyIntentCounts: Record<string, number> = {};
  let tieCount = 0;

  rows.forEach((row) => {
    const prog = PROGRAMS[row.resultProgram] ? row.resultProgram : (LEGACY_NAME_ALIASES[row.resultProgram] ?? row.resultProgram);
    if (programCounts[prog] !== undefined) {
      programCounts[prog] = (programCounts[prog] ?? 0) + 1;
    }

    const storedTopThree = (row.scoreSnapshot || [])
      .map((item) => ({
        ...item,
        program: PROGRAMS[item.program] ? item.program : (LEGACY_NAME_ALIASES[item.program] ?? item.program),
      }))
      .filter((item) => programNames.includes(item.program))
      .slice(0, 3);
    const placements = storedTopThree.length ? storedTopThree : [{ program: prog, area: row.resultArea, score: 0 }];
    placements.forEach((item, index) => {
      const counts = topThreeCounts[item.program];
      if (!counts) return;
      if (index === 0) counts.first += 1;
      if (index === 1) counts.second += 1;
      if (index === 2) counts.third += 1;
      counts.count += 1;
    });

    if (row.scoreSnapshot && row.scoreSnapshot.length >= 2 && row.scoreSnapshot[0].score === row.scoreSnapshot[1].score) {
      tieCount += 1;
    }

    const area = programs[prog]?.area ?? row.resultArea;
    areaCounts[area] = (areaCounts[area] ?? 0) + 1;
    sexCounts[row.sex] = (sexCounts[row.sex] ?? 0) + 1;
    localityCounts[row.locality] = (localityCounts[row.locality] ?? 0) + 1;
    educationCounts[row.educationStatus] = (educationCounts[row.educationStatus] ?? 0) + 1;
    if (row.studyIntent) {
      studyIntentCounts[row.studyIntent] = (studyIntentCounts[row.studyIntent] ?? 0) + 1;
    }

    let group = "<18";
    if (typeof row.age === "number" && row.age > 0) {
      group = row.age < 18 ? "<18" : row.age <= 24 ? "18–24" : row.age <= 34 ? "25–34" : "35+";
    } else if (row.ageGroup) {
      if (row.ageGroup === "13-15" || row.ageGroup === "16-18") group = "<18";
      else if (row.ageGroup === "19-25") group = "18–24";
      else group = "25–34";
    }
    if (ageGroups[group] !== undefined) {
      ageGroups[group] += 1;
    }
  });

  const ranking = programNames.map((program) => ({
    program,
    area: programs[program]?.area ?? "Otras",
    count: programCounts[program] ?? 0,
  })).sort((a, b) => b.count - a.count || a.program.localeCompare(b.program));

  const topThreeRanking = programNames.map((program) => ({
    program,
    area: programs[program]?.area ?? "Otras",
    ...topThreeCounts[program],
  })).sort((a, b) => b.count - a.count || b.first - a.first || a.program.localeCompare(b.program));

  const rowsWithAge = rows.filter((r) => typeof r.age === "number" && r.age > 0);
  const tieRate = total > 0 ? Number(((tieCount / total) * 100).toFixed(1)) : 0;

  return {
    total,
    averageAge: rowsWithAge.length ? Number((rowsWithAge.reduce((sum, row) => sum + row.age!, 0) / rowsWithAge.length).toFixed(1)) : 0,
    tieCount,
    tieRate,
    topProgram: ranking[0] ?? null,
    ranking,
    topThreeRanking,
    areaDistribution: Object.entries(areaCounts).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value),
    sexDistribution: safeDistributionRecord(sexCounts),
    ageDistribution: safeDistributionRecord(ageGroups),
    localityDistribution: safeDistributionRecord(localityCounts),
    educationDistribution: safeDistributionRecord(educationCounts),
    studyIntentDistribution: safeDistributionRecord(studyIntentCounts),
  };
}

export function calculateAnalytics(
  rows: Awaited<ReturnType<typeof listVocationalAssessments>>,
  catalogVersionFilter?: string
) {
  const activeVersion = catalogVersionFilter || CATALOG_VERSION;
  const filteredRows = catalogVersionFilter
    ? rows.filter((row) => row.catalogVersion === catalogVersionFilter)
    : rows;
  const officialAnalytics = calculateCatalogAnalytics(filteredRows, PROGRAM_NAMES, PROGRAMS);

  const officialView = {
    version: activeVersion,
    label: "Catálogo Único Oficial (18 Tecnicaturas Superiores)",
    programCount: PROGRAM_NAMES.length,
    ...officialAnalytics,
  };

  const catalogViews = [officialView];

  return {
    version: activeVersion,
    label: officialView.label,
    programCount: PROGRAM_NAMES.length,
    ...officialAnalytics,
    totalAll: rows.length,
    catalogViews,
    unknownCatalogTotal: 0,
    unknownCatalogVersions: [],
  };
}

export const appRouter = router({
  // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      if (typeof ctx.res?.clearCookie === "function") {
        ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      } else if (typeof (ctx.res as any)?.setHeader === "function") {
        (ctx.res as any).setHeader(
          "Set-Cookie",
          serializeCookie(COOKIE_NAME, "", {
            httpOnly: Boolean(cookieOptions.httpOnly),
            secure: Boolean(cookieOptions.secure),
            sameSite: cookieOptions.sameSite as "lax" | "strict" | "none" | undefined,
            path: cookieOptions.path ?? "/",
            maxAge: 0,
            expires: new Date(0),
          })
        );
      }
      return {
        success: true,
      } as const;
    }),
  }),

  adminAuth: router({
    login: publicProcedure
      .input(z.object({ username: z.string().trim().min(1, "El usuario es obligatorio"), password: z.string().min(1, "La contraseña es obligatoria") }))
      .mutation(async ({ input, ctx }) => {
        enforceAdminRateLimit(ctx.req, "admin_login");
        await ensureInitialAdminSeeded();
        const user = await getAdminUserByUsername(input.username);
        if (!user) {
          await recordVocationalAdminAction("login", "denied", { username: input.username }, ctx.clientIp, input.username);
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Credenciales incorrectas." });
        }
        const matches = await bcrypt.compare(input.password, user.passwordHash);
        if (!matches) {
          await recordVocationalAdminAction("login", "denied", { username: input.username }, ctx.clientIp, input.username);
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Credenciales incorrectas." });
        }
        clearAdminRateLimit(ctx.req, "admin_login");
        const token = await signAdminToken({
          id: user.id,
          username: user.username,
          role: user.role,
        });
        setAdminCookie(ctx.res, token);
        await recordVocationalAdminAction("login", "success", { username: user.username, role: user.role }, ctx.clientIp, user.username);
        return {
          success: true,
          user: { id: user.id, username: user.username, role: user.role },
        };
      }),
    logout: publicProcedure.mutation(async ({ ctx }) => {
      if (ctx.adminUser) {
        await recordVocationalAdminAction("logout", "success", {}, ctx.clientIp, ctx.adminUser.username);
      }
      clearAdminCookie(ctx.res);
      return { success: true };
    }),
    me: publicProcedure.query(({ ctx }) => {
      return ctx.adminUser;
    }),
  }),

  vocational: router({
    submit: publicProcedure.input(assessmentInput).mutation(async ({ input, ctx }) => {
      requireOpenHistoricalArchive("assessment");
      enforceSubmitRateLimit(ctx.req, ctx.clientIp);
      const normalizedSelections = normalizeSelections(input.selections);
      if (Array.isArray(input.selections)) {
        input.selections.forEach((selection, index) => {
          if (selection >= (QUESTIONS[index]?.options.length ?? 0)) throw new Error("Hay una respuesta fuera del rango permitido.");
        });
      }
      if (!hasScorableSignal(normalizedSelections)) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Para calcular una afinidad, elegí al menos una actividad que te represente.",
        });
      }
      const scores = scoreSelections(normalizedSelections);
      const winner = scores[0];
      if (!winner) throw new Error("No fue posible calcular el resultado.");
      const computedAgeGroup = categorizeAge(input.age, input.ageGroup);
      const id = await createVocationalAssessment({
        firstName: null,
        lastName: null,
        age: input.age ?? null,
        ageGroup: computedAgeGroup,
        sex: input.sex,
        studyIntent: input.studyIntent,
        locality: input.locality,
        educationStatus: input.educationStatus,
        dataConsent: input.dataConsent,
        resultProgram: winner.program,
        resultArea: winner.area,
        scoreSnapshot: scores,
        questionnaireVersion: QUESTIONNAIRE_VERSION,
        catalogVersion: CATALOG_VERSION,
        engineVersion: ENGINE_VERSION,
        selections: normalizedSelections,
      });
      return { id, winner, topThree: scores.slice(0, 3), interestProfile: getInterestProfile(normalizedSelections) };
    }),
    analytics: viewerProcedure
      .input(z.object({ catalogVersion: z.string().optional() }).optional())
      .query(async ({ input }) => {
        const db = await getDb();
        if (db) {
          try {
            return await getAggregatedAnalytics(input?.catalogVersion, { throwOnError: true });
          } catch (error) {
            console.error("[Analytics] Falló agregación SQL directa; aplicando fallback sobre filas:", error);
            return calculateAnalytics(await listVocationalAssessments(), input?.catalogVersion);
          }
        }
        return calculateAnalytics(await listVocationalAssessments(), input?.catalogVersion);
      }),
    deleteAssessment: adminProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .mutation(async ({ input, ctx }) => {
        if (HISTORICAL_ARCHIVE.enabled) {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: `${HISTORICAL_ARCHIVE_MESSAGE} (No se permite eliminar evaluaciones en el archivo histórico).`,
          });
        }
        enforceAdminRateLimit(ctx.req, "delete_assessment");
        const actor = ctx.adminUser.username;
        clearAdminRateLimit(ctx.req, "delete_assessment");
        const deleted = await deleteVocationalAssessment(input.id);
        if (!deleted) {
          throw new TRPCError({ code: "NOT_FOUND", message: "La evaluación no fue encontrada." });
        }
        await recordVocationalAdminAction("delete_assessment", "success", { assessmentId: input.id }, ctx.clientIp, actor);
        return { success: true, id: input.id };
      }),
    exportCsv: adminProcedure
      .input(
        z
          .object({
            table: z.enum(["evaluations", "affinities", "responses"]).optional(),
          })
          .optional()
      )
      .mutation(async ({ input, ctx }) => {
        enforceAdminRateLimit(ctx.req, "export");
        const actor = ctx.adminUser.username;
        clearAdminRateLimit(ctx.req, "export");
        const table = input?.table ?? "evaluations";
        const db = await getDb();
        const { content, filename, recordCount } = db
          ? await exportDimensionalCsv(table)
          : await exportDimensionalCsv(table, await listVocationalAssessments());
        const backupReceipt = createBackupReceipt(recordCount, table);
        await recordVocationalAdminAction("export_csv", "success", { table, recordCount }, ctx.clientIp, actor);
        return {
          content,
          filename,
          backupReceipt,
          table,
        };
      }),
    createResetChallenge: adminProcedure.mutation(() => {
      requireOpenHistoricalArchive("reset");
      return { challenge: createResetChallenge() };
    }),
    reset: adminProcedure
      .input(z.object({ challenge: z.string().min(20).max(500), backupReceipt: z.string().min(20).max(500) }))
      .mutation(async ({ input, ctx }) => {
        requireOpenHistoricalArchive("reset");
        enforceAdminRateLimit(ctx.req, "reset");
        const actor = ctx.adminUser.username;
        clearAdminRateLimit(ctx.req, "reset");
        if (!isValidResetChallenge(input.challenge)) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "La confirmación de reinicio venció o no es válida." });
        }
        const backup = verifyBackupReceipt(input.backupReceipt);
        if (!backup) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Antes de reiniciar necesitás descargar una copia reciente del CSV." });
        }
        const deleted = await deleteAllVocationalAssessments();
        await recordVocationalAdminAction("reset", "success", { deleted, backupRecordCount: backup.recordCount }, ctx.clientIp, actor);
        return { deleted };
      }),
  }),
});

export type AppRouter = typeof appRouter;
