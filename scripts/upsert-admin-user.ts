import "dotenv/config";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql, { type PoolOptions } from "mysql2/promise";
import { adminUsers } from "../drizzle/schema";

type AdminRole = "admin" | "viewer";

const BCRYPT_COST_FACTOR = 10;
const VALID_ROLES = new Set<AdminRole>(["admin", "viewer"]);

type ParsedArgs = {
  username?: string;
  password?: string;
  role?: string;
  name?: string;
  help: boolean;
};

function printUsage(): void {
  console.log(`Uso:
  pnpm exec tsx scripts/upsert-admin-user.ts --username <usuario> --password <clave> --role <admin|viewer> [--name <nombre>]

Variables de entorno alternativas (si no se pasan por CLI):
  ADMIN_USERNAME (o UPSERT_ADMIN_USERNAME)
  ADMIN_PASSWORD (o UPSERT_ADMIN_PASSWORD)
  ADMIN_ROLE     (o UPSERT_ADMIN_ROLE)   [por defecto: viewer]
  ADMIN_NAME     (o UPSERT_ADMIN_NAME)   [opcional; la tabla admin_users no almacena nombre]
  DATABASE_URL                           [requerida; se carga automáticamente desde .env]`);
}

function parseCliArgs(argv: string[]): ParsedArgs {
  const parsed: ParsedArgs = { help: false };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      parsed.help = true;
      continue;
    }

    if (!arg.startsWith("--")) {
      throw new Error(`Argumento no reconocido: "${arg}". Usá --help para ver las opciones.`);
    }

    const eqIndex = arg.indexOf("=");
    let flag: string;
    let value: string | undefined;

    if (eqIndex !== -1) {
      flag = arg.slice(2, eqIndex);
      value = arg.slice(eqIndex + 1);
    } else {
      flag = arg.slice(2);
      value = argv[i + 1];
      if (value === undefined || value.startsWith("--")) {
        throw new Error(`El parámetro --${flag} requiere un valor.`);
      }
      i += 1;
    }

    switch (flag) {
      case "username":
        parsed.username = value;
        break;
      case "password":
        parsed.password = value;
        break;
      case "role":
        parsed.role = value;
        break;
      case "name":
        parsed.name = value;
        break;
      default:
        throw new Error(`Parámetro desconocido: --${flag}. Usá --help para ver las opciones.`);
    }
  }

  return parsed;
}

function isLocalDatabaseHost(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase();
  return (
    normalized === "localhost" ||
    normalized === "127.0.0.1" ||
    normalized === "::1" ||
    normalized === "[::1]"
  );
}

function buildMysqlPoolOptions(databaseUrl: string): {
  poolOptions: PoolOptions;
  hostLabel: string;
  databaseName: string;
} {
  const parsed = new URL(databaseUrl);
  const hostname = parsed.hostname || "localhost";
  const port = parsed.port ? Number(parsed.port) : 3306;
  const user = parsed.username ? decodeURIComponent(parsed.username) : undefined;
  const password = parsed.password ? decodeURIComponent(parsed.password) : undefined;
  const database = parsed.pathname ? decodeURIComponent(parsed.pathname.replace(/^\/+/, "")) : undefined;

  const poolOptions: PoolOptions = {
    host: hostname,
    port,
    user,
    password,
    database,
    waitForConnections: true,
    connectionLimit: 2,
  };

  if (!isLocalDatabaseHost(hostname)) {
    let rejectUnauthorized = true;
    const sslParam = parsed.searchParams.get("ssl");
    if (sslParam) {
      try {
        const parsedSsl = JSON.parse(sslParam) as { rejectUnauthorized?: boolean };
        if (typeof parsedSsl?.rejectUnauthorized === "boolean") {
          rejectUnauthorized = parsedSsl.rejectUnauthorized;
        }
      } catch {
        // Mantiene verificación estricta TLSv1.2+ si ssl no es JSON (ej. ssl=true)
      }
    }
    poolOptions.ssl = {
      minVersion: "TLSv1.2",
      rejectUnauthorized,
    };
  }

  return {
    poolOptions,
    hostLabel: `${hostname}:${port}`,
    databaseName: database || "(sin especificar)",
  };
}

async function main(): Promise<void> {
  const cli = parseCliArgs(process.argv.slice(2));
  if (cli.help) {
    printUsage();
    return;
  }

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error("La variable de entorno DATABASE_URL es obligatoria (definila en .env o en el entorno).");
  }

  const username = (cli.username ?? process.env.ADMIN_USERNAME ?? process.env.UPSERT_ADMIN_USERNAME ?? "").trim();
  const password = cli.password ?? process.env.ADMIN_PASSWORD ?? process.env.UPSERT_ADMIN_PASSWORD ?? "";
  const rawRole = (cli.role ?? process.env.ADMIN_ROLE ?? process.env.UPSERT_ADMIN_ROLE ?? "viewer").trim().toLowerCase();
  const displayName = (cli.name ?? process.env.ADMIN_NAME ?? process.env.UPSERT_ADMIN_NAME ?? "").trim();

  if (!username) {
    throw new Error("El nombre de usuario (--username o ADMIN_USERNAME) es obligatorio.");
  }
  if (username.length > 64) {
    throw new Error("El nombre de usuario no puede superar los 64 caracteres.");
  }
  if (!password || password.length < 8) {
    throw new Error("La contraseña (--password o ADMIN_PASSWORD) es obligatoria y debe tener al menos 8 caracteres.");
  }
  if (!VALID_ROLES.has(rawRole as AdminRole)) {
    throw new Error(`Rol inválido: "${rawRole}". Los roles permitidos son "admin" o "viewer".`);
  }
  const role = rawRole as AdminRole;

  const { poolOptions, hostLabel, databaseName } = buildMysqlPoolOptions(databaseUrl);
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST_FACTOR);

  const pool = mysql.createPool(poolOptions);
  const db = drizzle(pool);

  try {
    const existing = await db
      .select({
        id: adminUsers.id,
        username: adminUsers.username,
        role: adminUsers.role,
      })
      .from(adminUsers)
      .where(eq(adminUsers.username, username))
      .limit(1);

    const existed = existing.length > 0;

    await db
      .insert(adminUsers)
      .values({
        username,
        passwordHash,
        role,
      })
      .onDuplicateKeyUpdate({
        set: {
          passwordHash,
          role,
        },
      });

    const [saved] = await db
      .select({
        id: adminUsers.id,
        username: adminUsers.username,
        role: adminUsers.role,
        createdAt: adminUsers.createdAt,
      })
      .from(adminUsers)
      .where(eq(adminUsers.username, username))
      .limit(1);

    console.log("Usuario administrativo procesado correctamente:");
    console.log(`  - Operación : ${existed ? "actualizado (rol y hash)" : "creado"}`);
    console.log(`  - ID        : ${saved?.id ?? "(desconocido)"}`);
    console.log(`  - Usuario   : ${saved?.username ?? username}`);
    console.log(`  - Rol       : ${saved?.role ?? role}`);
    console.log(`  - Hash      : bcryptjs (factor de costo ${BCRYPT_COST_FACTOR}, oculto por seguridad)`);
    console.log(`  - Destino   : ${hostLabel}/${databaseName}`);
    if (displayName) {
      console.log(`  - Nota      : --name fue omitido porque la tabla admin_users solo almacena username, passwordHash y role.`);
    }
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Error desconocido al procesar el usuario.";
  console.error(`[upsert-admin-user] Error: ${message}`);
  process.exitCode = 1;
});
