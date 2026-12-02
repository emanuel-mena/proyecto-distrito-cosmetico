const { test, expect, loadData, logger } = require("../../fixtures/test");

const cases = loadData("auth");

test.describe("Registro de usuarios", () => {
  test("AUTH-04 Registro exitoso y primer inicio de sesión con la cuenta nueva", async ({ pages, database }) => {
    const data = cases.registerSuccess;

    await pages.login.open();
    await logger.step("Completar el registro", () => pages.login.register(data));

    await logger.step("Se confirma la creación y vuelve a la pestaña de login", async () => {
      await pages.login.expectBanner(data.mensaje, "success");
      await pages.login.expectActiveTab("login");
    });

    await logger.step("El usuario quedó persistido como cliente", async () => {
      const user = await database.findUserByEmail(data.correo);
      expect(user).toMatchObject({ nombre: data.nombre, correo: data.correo, rol: "cliente" });
      expect(user.password).not.toBe(data.password);
    });

    await logger.step("La cuenta nueva puede iniciar sesión", async () => {
      await pages.login.login(data.correo, data.password);
      await pages.home.expectAt("/");
      await pages.home.header.expectGreeting(data.nombre.split(" ")[0]);
    });
  });

  test("AUTH-05 Registro rechazado por correo ya registrado", async ({ pages, seed, database }) => {
    const existing = seed.users[cases.registerDuplicate.usuario];

    await pages.login.open();
    await logger.step("Registrar un correo existente", () =>
      pages.login.register({ nombre: "Otra Persona", correo: existing.correo, password: "Duplicado-2026" }),
    );
    await logger.step("Se advierte que el correo existe y no se crea otro usuario", async () => {
      await pages.login.expectBanner(cases.registerDuplicate.mensaje, "warning");
      await pages.login.expectActiveTab("register");
      const user = await database.findUserByEmail(existing.correo);
      expect(user.nombre).toBe(existing.nombre);
    });
  });

  for (const data of cases.registerValidation) {
    test(`AUTH-06 Validación del formulario de registro: ${data.caso}`, async ({ pages, database }) => {
      await pages.login.open();
      await logger.step("Enviar el registro con un dato inválido", () => pages.login.register(data));
      await logger.step("Solo el campo inválido se marca y no se crea la cuenta", async () => {
        await pages.login.expectFieldErrors(pages.login.registerFields, data.errores);
        await expect(pages.login.statusBanner).toBeHidden();
        expect(await database.findUserByEmail(data.correo)).toBeNull();
      });
    });
  }
});
