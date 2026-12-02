const { test, expect, loadData, logger } = require("../../fixtures/test");

const cases = loadData("auth");

test.describe("Inicio de sesión", () => {
  for (const data of cases.loginSuccess) {
    test(`AUTH-01 Login exitoso como ${data.caso}`, async ({ pages, seed }) => {
      const user = seed.users[data.usuario];

      await logger.step("Abrir la página de acceso", () => pages.login.open());
      await logger.step(`Iniciar sesión como ${user.correo}`, () =>
        pages.login.login(user.correo, user.password),
      );

      await logger.step("Redirige a la tienda con la sesión iniciada", async () => {
        await pages.home.expectAt("/");
        await pages.home.header.expectGreeting(user.nombre.split(" ")[0]);
      });

      await logger.step("El acceso al panel depende del rol", async () => {
        if (data.accesoAdmin) await expect(pages.home.header.adminLink).toBeVisible();
        else await expect(pages.home.header.adminLink).toBeHidden();
      });

      await logger.step("La sesión persiste al recargar", async () => {
        await pages.home.reload();
        await pages.home.header.expectGreeting(user.nombre.split(" ")[0]);
      });
    });
  }

  for (const data of cases.loginRejected) {
    test(`AUTH-02 Login rechazado: ${data.caso}`, async ({ pages }) => {
      await pages.login.open();
      await logger.step("Enviar credenciales inválidas", () =>
        pages.login.login(data.correo, data.password),
      );
      await logger.step("Se muestra el error del servidor y no se inicia sesión", async () => {
        await pages.login.expectBanner(data.mensaje, "danger");
        await pages.login.expectAt("/login");
        await expect(pages.login.page.evaluate(() => localStorage.getItem("dcApiSessionV1"))).resolves.toBeNull();
      });
    });
  }

  for (const data of cases.loginValidation) {
    test(`AUTH-03 Validación del formulario de login: ${data.caso}`, async ({ page, pages }) => {
      const authRequests = [];
      page.on("request", (request) => {
        if (request.url().includes("/api/auth/")) authRequests.push(request.url());
      });

      await pages.login.open();
      await logger.step("Enviar el formulario con datos inválidos", () =>
        pages.login.login(data.correo, data.password),
      );
      await logger.step("Los campos inválidos muestran su mensaje y no se llama a la API", async () => {
        await pages.login.expectFieldErrors(pages.login.loginFields, data.errores);
        await expect(pages.login.statusBanner).toBeHidden();
        expect(authRequests).toEqual([]);
      });
    });
  }
});
