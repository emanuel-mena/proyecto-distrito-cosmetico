// Los precios se muestran con Intl (es-CR): "₡18 500" o "USD 37,00". Para no
// depender de los espacios especiales que usa cada versión de ICU, las pruebas
// comparan el valor numérico y el símbolo por separado.

function parseAmount(text) {
  const numeric = String(text)
    .replace(/[^\d,.-]/g, "")
    .replace(/\.(?=\d{3}(\D|$))/g, "")
    .replace(",", ".");
  const value = Number(numeric);
  if (Number.isNaN(value)) throw new Error(`No se pudo interpretar el monto "${text}"`);
  return value;
}

const sumLines = (lines, prices) =>
  lines.reduce((total, line) => total + prices[line.nombre] * line.cantidad, 0);

module.exports = { parseAmount, sumLines };
