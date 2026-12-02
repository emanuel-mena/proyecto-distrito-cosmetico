const { test, expect, loadData, logger } = require("../../fixtures/test");

const cases = loadData("admin");

test.describe("Administración", () => {
  test("ADM-01 Crear un producto lo publica en el catálogo de su categoría", async ({ pages, sessionAs, seed, database }) => {
    const data = cases.newProduct;
    const admin = await sessionAs(seed.users.admin);
    await admin.admin.open();

    await logger.step(`Crear "${data.nombre}"`, () => admin.admin.createProduct(data));

    await logger.step("La tabla de productos lo lista con su stock", async () => {
      const row = admin.admin.row(data.nombre);
      await expect(row).toBeVisible();
      await expect(row).toContainText(data.categoria);
      await expect(row.getByRole("cell", { name: String(data.stock), exact: true })).toBeVisible();
      await expect(row).toContainText("Disponible");
    });

    await logger.step("Quedó persistido en la base", async () => {
      expect(await database.findProduct(data.nombre)).toMatchObject({
        categoria: data.categoria,
        precio: data.precio,
        stock: data.stock,
        disponible: data.disponible,
      });
    });

    // `pages` usa el contexto por defecto de la prueba, que no tiene sesión: es un invitado.
    await logger.step("Un invitado lo ve en la categoría pública", async () => {
      const catalog = pages.catalog(data.ruta);
      await catalog.open();
      await catalog.grid.openProduct(data.nombre);
      await catalog.productModal.expectProduct({
        nombre: data.nombre,
        categoria: data.categoria,
        precio: data.precio,
        disponibilidad: "Disponible",
      });
    });
  });

  test("ADM-02 Crear una categoría la agrega a la navegación de la tienda", async ({ sessionAs, seed, database }) => {
    const data = cases.newCategory;
    const admin = await sessionAs(seed.users.admin);
    await admin.admin.open();

    await logger.step(`Crear la categoría "${data.nombre}"`, () => admin.admin.createCategory(data));

    await logger.step("La tabla muestra nombre, slug y estado", async () => {
      const row = admin.admin.row(data.nombre);
      await expect(row).toContainText(data.slug);
      await expect(row).toContainText("Activa");
      expect(await database.findCategory(data.nombre)).toMatchObject({ slug: data.slug, activa: true });
    });

    await logger.step("La navegación principal enlaza la nueva categoría", async () => {
      await admin.home.open();
      await admin.home.header.goToCategory(data.nombre);
      const catalog = admin.catalog(data.ruta);
      await catalog.expectAt(data.ruta);
      await catalog.waitUntilReady();
      await catalog.expectHeading(data.nombre);
      await catalog.grid.expectProducts([]);
    });
  });

  test("ADM-03 El cambio de estado de una orden lo ve el cliente", async ({ sessionAs, seed, database }) => {
    const data = cases.orderStatus;
    const customer = seed.users[data.cliente];

    const admin = await sessionAs(seed.users.admin);
    await admin.admin.open();

    await logger.step(`Cambiar ${data.numero} a "${data.nuevoEstado}"`, async () => {
      await admin.admin.tabs.orders.click();
      await expect(admin.admin.orderStatusSelect(data.numero)).toHaveValue(data.estadoInicial);
      await admin.admin.changeOrderStatus(data.numero, data.nuevoEstado);
    });

    await logger.step("El estado queda persistido", async () => {
      expect((await database.findOrderByNumber(data.numero)).estado).toBe(data.nuevoEstado);
      await admin.admin.reload();
      await admin.admin.tabs.orders.click();
      await expect(admin.admin.orderStatusSelect(data.numero)).toHaveValue(data.nuevoEstado);
    });

    await logger.step("El cliente ve el nuevo estado en Mi Cuenta", async () => {
      const client = await sessionAs(customer);
      await client.account.open();
      await client.account.expectOrder(data.numero, { estado: data.nuevoEstado });
    });
  });
});
