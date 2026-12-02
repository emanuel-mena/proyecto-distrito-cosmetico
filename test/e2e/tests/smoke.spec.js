const { test, expect, loadData, logger } = require("../fixtures/test");

const { home } = loadData("catalog");

test.describe("Smoke", () => {
  test("CAT-01 La tienda carga con encabezado, banners y secciones de productos", async ({ page, pages }) => {
    await logger.step("La API responde al health check", async () => {
      const response = await page.request.get("/api/health");
      expect(response.ok()).toBeTruthy();
      expect(await response.json()).toMatchObject({ ok: true });
    });

    await logger.step("Abrir la página de inicio", async () => {
      await pages.home.open();
      await pages.home.expectTitle("Distrito Cosmético");
    });

    await logger.step("El encabezado muestra búsqueda, carrito y saludo de invitado", async () => {
      await expect(pages.home.header.searchInput).toBeVisible();
      await expect(pages.home.header.cartLink).toBeVisible();
      await pages.home.header.expectGreeting("Invitado");
      await expect(pages.home.header.adminLink).toBeHidden();
      await expect(pages.home.promoBanners.getByRole("link")).toHaveCount(3);
    });

    for (const section of home.secciones) {
      await logger.step(`La sección "${section.titulo}" lista sus productos`, async () => {
        await pages.home.section(section.titulo).grid.expectProducts(section.productos);
      });
    }
  });
});
