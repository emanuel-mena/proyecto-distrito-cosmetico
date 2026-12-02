// Configuración única del entorno E2E. La comparten playwright.config, el
// servidor de pruebas y los workers para que todos usen la misma base y secreto.
const path = require("node:path");

const ROOT_DIR = path.resolve(__dirname, "../../..");
require("dotenv").config({ path: path.join(ROOT_DIR, ".env"), quiet: true });

const FALLBACK_SECRET = "e2e-only-jwt-secret-with-more-than-32-characters";
const configuredSecret = process.env.E2E_JWT_SECRET || process.env.JWT_SECRET || "";
const jwtSecret = configuredSecret.length >= 32 ? configuredSecret : FALLBACK_SECRET;

const port = Number(process.env.E2E_PORT || 3100);

const env = {
  rootDir: ROOT_DIR,
  port,
  baseURL: process.env.E2E_BASE_URL || `http://127.0.0.1:${port}`,
  externalServer: Boolean(process.env.E2E_BASE_URL),
  mongoUri:
    process.env.E2E_MONGODB_URI ||
    process.env.MONGODB_URI ||
    "mongodb://127.0.0.1:27017",
  dbName: process.env.E2E_DB_NAME || "distrito-cosmetico-e2e",
  dataDir: process.env.E2E_DATA_DIR
    ? path.resolve(ROOT_DIR, process.env.E2E_DATA_DIR)
    : path.resolve(__dirname, "../data"),
  reportsDir: path.join(ROOT_DIR, "reports", "e2e"),
  jwtSecret,
  ci: Boolean(process.env.CI),
};

// La suite borra la base antes de cada prueba: nunca debe apuntar a datos reales.
if (!/e2e|test/i.test(env.dbName)) {
  throw new Error(
    `E2E_DB_NAME="${env.dbName}" debe contener "e2e" o "test" porque la suite reinicia esa base.`,
  );
}

// src/utils/jwt.js lee el secreto desde process.env; se fija aquí para que los
// tokens generados por las pruebas sean válidos para el servidor E2E.
process.env.JWT_SECRET = env.jwtSecret;

module.exports = env;
