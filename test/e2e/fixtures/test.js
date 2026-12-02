// Fixtures compartidos: cada prueba recibe la base reiniciada, sus Page Objects
// y un ayudante para abrir sesiones sin pasar por el formulario de login.
const base = require("@playwright/test");
const db = require("../utils/database");
const logger = require("../utils/logger");
const { loadData } = require("../utils/data-loader");
const { storageStateFor } = require("../utils/session");
const { HomePage } = require("../pages/HomePage");
const { CatalogPage } = require("../pages/CatalogPage");
const { LoginPage } = require("../pages/LoginPage");
const { CartPage } = require("../pages/CartPage");
const { AccountPage } = require("../pages/AccountPage");
const { AdminPage } = require("../pages/AdminPage");

const createPages = (page) => ({
  home: new HomePage(page),
  catalog: (path) => new CatalogPage(page, path),
  login: new LoginPage(page),
  cart: new CartPage(page),
  account: new AccountPage(page),
  admin: new AdminPage(page),
});

const test = base.test.extend({
  // Conexión a MongoDB una sola vez por worker.
  database: [
    async ({}, use) => {
      await db.connect();
      await use(db);
      await db.disconnect();
    },
    { scope: "worker" },
  ],

  // Estado conocido antes de cada prueba (se ejecuta aunque la prueba no lo pida).
  seed: [
    async ({ database }, use, testInfo) => {
      logger.info(`▶ ${testInfo.titlePath.slice(1).join(" › ")}`);
      const seed = await database.resetDatabase();
      await use(seed);
      const outcome = testInfo.status === testInfo.expectedStatus ? "OK" : "FALLÓ";
      logger.info(`■ ${testInfo.title} -> ${outcome} (${testInfo.status}, ${testInfo.duration} ms)`);
    },
    { auto: true },
  ],

  // Errores de JavaScript en el navegador se adjuntan al reporte como evidencia.
  page: async ({ page }, use, testInfo) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await use(page);
    if (errors.length) {
      logger.warn(`Errores de consola en "${testInfo.title}": ${errors.join(" | ")}`);
      await testInfo.attach("errores-navegador", { body: errors.join("\n"), contentType: "text/plain" });
    }
  },

  pages: async ({ page }, use) => {
    await use(createPages(page));
  },

  /**
   * Abre un contexto de navegador nuevo con la sesión del usuario ya iniciada.
   * Devuelve sus Page Objects. Permite, por ejemplo, actuar como administrador
   * y luego verificar el resultado como cliente en la misma prueba.
   */
  sessionAs: async ({ browser, baseURL }, use, testInfo) => {
    const contexts = [];
    await use(async (user) => {
      const context = await browser.newContext({
        baseURL,
        storageState: storageStateFor(user, baseURL),
      });
      contexts.push(context);
      const page = await context.newPage();
      logger.info(`Sesión programática como ${user.correo} (${user.rol})`);
      return { page, ...createPages(page) };
    });
    for (const [index, context] of contexts.entries()) {
      for (const [pageIndex, page] of context.pages().entries()) {
        await testInfo.attach(`sesion-${index + 1}-pagina-${pageIndex + 1}`, {
          body: await page.screenshot({ fullPage: true }).catch(() => Buffer.alloc(0)),
          contentType: "image/png",
        });
      }
      await context.close();
    }
  },
});

module.exports = { test, expect: base.expect, loadData, logger };
