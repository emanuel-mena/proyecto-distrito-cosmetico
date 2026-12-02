// Configuración de la suite E2E (Playwright Test).
// Ejecutar con: npm run test:e2e
const path = require("node:path");
const { defineConfig, devices } = require("@playwright/test");
const env = require("../e2e/utils/env");

const e2eDir = path.resolve(__dirname, "../e2e");

module.exports = defineConfig({
  testDir: path.join(e2eDir, "tests"),
  outputDir: path.join(env.reportsDir, "test-results"),
  globalSetup: path.join(e2eDir, "global-setup.js"),
  globalTeardown: path.join(e2eDir, "global-teardown.js"),

  // Todas las pruebas comparten la misma base de datos E2E y la reinician en
  // cada caso, por eso se ejecutan en serie con un único worker.
  fullyParallel: false,
  workers: 1,
  forbidOnly: env.ci,
  retries: env.ci ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },

  reporter: [
    ["list"],
    ["html", { outputFolder: path.join(env.reportsDir, "html"), open: "never" }],
    ["junit", { outputFile: path.join(env.reportsDir, "junit.xml") }],
    ["json", { outputFile: path.join(env.reportsDir, "results.json") }],
  ],

  use: {
    baseURL: env.baseURL,
    locale: "es-CR",
    timezoneId: "America/Costa_Rica",
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
    screenshot: "on",
    trace: "retain-on-failure",
    video: "retain-on-failure",
  },

  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 900 } },
    },
  ],

  // Levanta API + SPA compilada contra la base aislada. Si E2E_BASE_URL está
  // definido se usa ese servidor ya desplegado.
  webServer: env.externalServer
    ? undefined
    : {
        command: "node test/e2e/utils/start-server.js",
        cwd: env.rootDir,
        url: `${env.baseURL}/api/health`,
        // Siempre un proceso nuevo: reinicia el límite de intentos de /api/auth.
        reuseExistingServer: false,
        timeout: 240_000,
        stdout: "pipe",
        stderr: "pipe",
      },
});
