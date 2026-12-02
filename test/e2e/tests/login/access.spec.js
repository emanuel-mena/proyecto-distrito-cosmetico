const { test, expect, loadData, logger } = require("../../fixtures/test");

const cases = loadData("auth");

test.describe("Control de acceso y sesión", () => {
  for (const data of cases.protectedRoutes) {
    test(`AUTH-07 Ruta protegida (${data.caso}) exige login y regresa al destino`, async ({ page, pages, seed }) => {
      const user = seed.users.cliente;

      await logger.step(`Visitar ${data.ruta} sin sesión`, async () => {
        await page.goto(data.ruta);
        await pages.login.waitUntilReady();
        await expect(page).toHaveURL(/\/login\?redirect=/);
        expect(new URL(page.url()).searchParams.get("redirect")).toBe(data.ruta);
      });

      await logger.step("Iniciar sesión", () => pages.login.login(user.correo, user.password));

      await logger.step("Vuelve a la ruta solicitada con los datos del usuario", async () => {
        await pages.account.expectAt(data.ruta);
        await pages.account.waitUntilReady();
        await pages.account.expectUser(user);
      });
    });
  }

  test("AUTH-08 Cerrar sesión limpia la sesión y vuelve a proteger la cuenta", async ({ page, pages, seed }) => {
    const user = seed.users.cliente;

    await pages.login.open();
    await pages.login.login(user.correo, user.password);
    await pages.home.expectAt("/");

    await logger.step("Ir a Mi Cuenta desde el encabezado", async () => {
      await pages.home.header.goToAccount();
      await pages.account.waitUntilReady();
    });

    await logger.step("Cerrar sesión", () => pages.account.logout());

    await logger.step("Se vuelve al login como invitado", async () => {
      await pages.login.expectAt("/login");
      expect(await page.evaluate(() => localStorage.getItem("dcApiSessionV1"))).toBeNull();
    });

    await logger.step("Mi Cuenta vuelve a exigir autenticación", async () => {
      await page.goto("/mi-cuenta");
      await expect(page).toHaveURL(/\/login\?redirect=/);
    });
  });

  test("AUTH-09 Un cliente no puede entrar al panel de administración", async ({ sessionAs, seed }) => {
    const client = await sessionAs(seed.users.cliente);

    await logger.step("El encabezado no ofrece el enlace Admin", async () => {
      await client.home.open();
      await client.home.header.expectGreeting(seed.users.cliente.nombre.split(" ")[0]);
      await expect(client.home.header.adminLink).toBeHidden();
    });

    await logger.step("Navegar directo a /admin redirige a la tienda", async () => {
      await client.page.goto("/admin");
      await client.home.expectAt("/");
      await expect(client.admin.heading).toBeHidden();
    });
  });
});
