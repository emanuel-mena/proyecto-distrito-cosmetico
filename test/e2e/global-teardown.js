// Elimina la base E2E al terminar. E2E_KEEP_DB=1 la conserva para depurar.
const db = require("./utils/database");
const logger = require("./utils/logger");

module.exports = async () => {
  if (process.env.E2E_KEEP_DB === "1") {
    logger.info("E2E_KEEP_DB=1: se conserva la base de pruebas");
    return;
  }
  try {
    await db.connect();
    await db.dropDatabase();
    logger.info("Base E2E eliminada");
  } catch (error) {
    logger.warn(`No se pudo eliminar la base E2E: ${error.message}`);
  } finally {
    await db.disconnect();
  }
};
