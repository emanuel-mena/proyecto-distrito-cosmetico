// Se ejecuta una vez antes de la suite: valida el entorno, verifica que la base
// E2E sea alcanzable y deja el log de ejecución limpio.
const fs = require("node:fs");
const env = require("./utils/env");
const db = require("./utils/database");
const logger = require("./utils/logger");

module.exports = async () => {
  fs.mkdirSync(env.reportsDir, { recursive: true });
  fs.rmSync(logger.file, { force: true });

  logger.info(`Suite E2E sobre ${env.baseURL}`);
  logger.info(`Base de datos aislada: ${env.dbName}`);
  logger.info(`Datos de prueba: ${env.dataDir}`);

  try {
    await db.connect();
    await db.resetDatabase();
  } catch (error) {
    throw new Error(
      `No se pudo preparar la base E2E "${env.dbName}". Revise E2E_MONGODB_URI/MONGODB_URI. ${error.message}`,
    );
  } finally {
    await db.disconnect();
  }
};
