import "dotenv/config";
import express from "express";
import { createServer } from "node:http";
import net from "node:net";
import helmet from "helmet";
import cors from "cors";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { appRouter } from "../routers.js";
import { createContext } from "./context.js";
import { serveStatic } from "./static.js";
import { isAllowedRequestOrigin } from "./corsOrigin.js";
import { validateEnvironmentSecrets } from "./env.js";
import { ensureInitialAdminSeeded } from "../db.js";

export { validateEnvironmentSecrets };

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  validateEnvironmentSecrets();
  await ensureInitialAdminSeeded();

  const app = express();
  const server = createServer(app);

  // Confianza en el proxy inverso (Render, Nginx, Traefik, Cloudflare, etc.)
  app.set("trust proxy", 1);

  // Cabeceras de seguridad HTTP con Helmet
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    })
  );

  // Política de CORS normalizada con soporte automático para same-origin detrás de proxy HTTPS
  app.use(
    cors((req, callback) => {
      const origin = req.headers.origin;
      if (!origin || isAllowedRequestOrigin(origin, req)) {
        return callback(null, {
          origin: true,
          credentials: true,
          methods: ["GET", "POST", "OPTIONS"],
          allowedHeaders: ["Content-Type", "Authorization", "x-trpc-source"],
        });
      }
      return callback(new Error("Acceso bloqueado por política de CORS"), { origin: false });
    })
  );

  // Reducción estricta de límites de payload a 1MB
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ limit: "1mb", extended: true }));

  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );

  // En desarrollo se carga dinámicamente el servidor de desarrollo sin arrastrarlo al bundle de producción
  if (process.env.NODE_ENV === "development") {
    const devEntry = ["./", "vi", "te.js"].join("");
    const { setupVite } = (await import(devEntry)) as typeof import("./vite.js");
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = Number(process.env.PORT || 3000);

  if (process.env.NODE_ENV === "production") {
    server.listen(preferredPort, "0.0.0.0", () => {
      console.log(`Server running on http://0.0.0.0:${preferredPort}/`);
    });
  } else {
    const port = await findAvailablePort(preferredPort);
    if (port !== preferredPort) {
      console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
    }
    server.listen(port, () => {
      console.log(`Server running on http://localhost:${port}/`);
    });
  }
}

if (process.env.NODE_ENV !== "test") {
  startServer().catch(console.error);
}
