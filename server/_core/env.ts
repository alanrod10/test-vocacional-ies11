export const ENV = {
  appId: process.env.VITE_APP_ID ?? "",
  cookieSecret: process.env.JWT_SECRET ?? "",
  databaseUrl: process.env.DATABASE_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  isProduction: process.env.NODE_ENV === "production",
};

export function validateEnvironmentSecrets() {
  const jwtSecret = process.env.JWT_SECRET?.trim();
  const adminPassword = process.env.ADMIN_ACTION_PASSWORD?.trim();

  if (!jwtSecret) {
    throw new Error("[Seguridad] La variable de entorno JWT_SECRET es obligatoria y no puede estar vacía.");
  }
  if (!adminPassword) {
    throw new Error("[Seguridad] La variable de entorno ADMIN_ACTION_PASSWORD es obligatoria y no puede estar vacía.");
  }
}
