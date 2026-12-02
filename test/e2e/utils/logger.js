// Log de ejecución: cada paso queda en consola, en el reporte HTML (test.step)
// y en reports/e2e/execution.log para adjuntarlo como evidencia.
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("@playwright/test");
const env = require("./env");

const LOG_FILE = path.join(env.reportsDir, "execution.log");

function write(level, message) {
  const line = `[${new Date().toISOString()}] [${level}] ${message}`;
  if (!env.ci || level !== "DEBUG") console.log(line);
  try {
    fs.mkdirSync(env.reportsDir, { recursive: true });
    fs.appendFileSync(LOG_FILE, `${line}\n`);
  } catch {
    // El log en archivo es evidencia adicional; un fallo de disco no debe romper la prueba.
  }
}

const logger = {
  file: LOG_FILE,
  info: (message) => write("INFO", message),
  warn: (message) => write("WARN", message),
  error: (message) => write("ERROR", message),
  debug: (message) => write("DEBUG", message),
  /** Ejecuta un paso con nombre visible en el reporte HTML y en el log. */
  async step(name, action) {
    write("STEP", name);
    return test.step(name, async () => {
      try {
        return await action();
      } catch (error) {
        write("ERROR", `${name} -> ${error.message.split("\n")[0]}`);
        throw error;
      }
    });
  },
};

module.exports = logger;
