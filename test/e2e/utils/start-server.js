// Levanta el sistema completo para E2E: compila la SPA si hace falta y arranca
// Express (API + SPA en un solo origen) contra la base aislada de pruebas.
// Lo invoca el bloque webServer de test/config/playwright.config.js.
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const mongoose = require("mongoose");
const env = require("./env");

const indexFile = path.join(env.rootDir, "public", "index.html");

function buildFrontend() {
  console.log("[e2e] Compilando el frontend (npm run build)...");
  const result = spawnSync(process.execPath, [path.join(env.rootDir, "scripts", "build-frontend.js")], {
    cwd: env.rootDir,
    stdio: "inherit",
  });
  if (result.status !== 0) {
    throw new Error("La compilación del frontend falló");
  }
}

async function main() {
  if (process.env.E2E_BUILD === "1" || !fs.existsSync(indexFile)) buildFrontend();

  // server.js decide si sirve la SPA al cargarse, por eso se requiere después del build.
  const { app } = require("../../../src/server");
  await mongoose.connect(env.mongoUri, { dbName: env.dbName });
  app.listen(env.port, "127.0.0.1", () => {
    console.log(`[e2e] Servidor listo en ${env.baseURL} (base ${env.dbName})`);
  });
}

main().catch((error) => {
  console.error(`[e2e] No se pudo iniciar el servidor: ${error.message}`);
  process.exit(1);
});
