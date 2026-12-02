// Lectura de los conjuntos de datos externos (data-driven). Cambiar E2E_DATA_DIR
// permite ejecutar la misma suite con otro juego de archivos JSON sin tocar código.
const fs = require("node:fs");
const path = require("node:path");
const env = require("./env");

const cache = new Map();

function loadData(name) {
  if (!cache.has(name)) {
    const file = path.join(env.dataDir, `${name}.json`);
    if (!fs.existsSync(file)) {
      throw new Error(`No existe el archivo de datos E2E: ${file}`);
    }
    try {
      cache.set(name, JSON.parse(fs.readFileSync(file, "utf8")));
    } catch (error) {
      throw new Error(`El archivo ${file} no contiene JSON válido: ${error.message}`);
    }
  }
  // Copia profunda: una prueba no puede alterar los datos que lee otra.
  return structuredClone(cache.get(name));
}

module.exports = { loadData };
