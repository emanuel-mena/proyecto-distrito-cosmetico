const { test, expect, loadData, logger } = require("../../fixtures/test");
const { parseAmount } = require("../../utils/money");

const cases = loadData("catalog");

// /api/currency depende de un servicio público de tipos de cambio. Para que la
// suite sea repetible se simula solo esa respuesta; el resto del flujo es real.
test.describe("Cambio de moneda", () => {
  for (const data of cases.currency) {
    test(`CUR-01 Selector de moneda: ${data.caso}`, async ({ page, pages }) => {
      await page.route("**/api/currency/convert**", (route) =>
        route.fulfill({ status: data.respuesta.status, json: data.respuesta.body }),
      );
      const catalog = pages.catalog("/promociones");
      await catalog.open();
      const card = catalog.grid.card(data.producto).locator(".product-price");

      await logger.step(`Seleccionar ${data.moneda}`, () => catalog.header.selectCurrency(data.moneda));

      await logger.step(`Los precios quedan en ${data.monedaFinal}`, async () => {
        await expect(catalog.header.currencySelect).toHaveValue(data.monedaFinal);
        await expect(card).toContainText(data.simbolo);
        await expect.poll(async () => parseAmount(await card.textContent())).toBe(data.precioEsperado);
      });

      await logger.step("Se informa el resultado al usuario", async () => {
        const warning = page.locator(".app-status-banner--warning");
        if (data.aviso) await expect(warning).toContainText(data.aviso);
        else await expect(warning).toBeHidden();
      });

      await logger.step("La preferencia de moneda persiste al recargar", async () => {
        await catalog.reload();
        await expect(catalog.header.currencySelect).toHaveValue(data.monedaFinal);
        await expect.poll(async () => parseAmount(await card.textContent())).toBe(data.precioEsperado);
      });
    });
  }
});
