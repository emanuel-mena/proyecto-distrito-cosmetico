const { test, expect, loadData, logger } = require("../../fixtures/test");

const cases = loadData("checkout");

test.describe("Finalización de compra", () => {
  test("CHK-01 Compra exitosa: descuenta stock y la orden aparece en Mi Cuenta", async ({ sessionAs, seed, database }) => {
    const data = cases.purchase;
    const user = seed.users[data.usuario];
    const total = data.productos.reduce((sum, l) => sum + seed.products[l.nombre].precio * l.cantidad, 0);
    const count = data.productos.reduce((sum, l) => sum + l.cantidad, 0);
    await database.setCart(user, data.productos);

    const client = await sessionAs(user);
    await client.cart.open();
    await client.cart.expectLines(data.productos);
    await client.cart.expectSummary({ count, total });

    await logger.step("Completar los datos de entrega", () => client.cart.fillDelivery(data.entrega));

    await logger.step("Confirmar la compra", async () => {
      await client.cart.checkoutButton.click();
      await client.cart.confirmDialog.expectOpen("Confirmar compra", "Tu pedido por");
      await client.cart.confirmDialog.accept("Confirmar compra", "Confirmar pedido");
    });

    await logger.step("Se notifica el éxito y el carrito queda vacío", async () => {
      await client.cart.toast.expectMessage(data.mensaje, "success");
      await client.cart.expectEmpty();
      await client.cart.header.expectCartCount(0);
    });

    let order;
    await logger.step("La orden y el stock quedaron persistidos", async () => {
      const orders = await database.findOrders(user);
      order = orders.find((item) => item.numero.startsWith("PED-") && item.numero !== "PED-E2E-0001");
      expect(order).toMatchObject({ total, estado: "Pendiente", ...data.entrega });
      for (const line of data.productos) {
        const product = await database.findProduct(line.nombre);
        expect(product.stock).toBe(seed.products[line.nombre].stock - line.cantidad);
      }
    });

    await logger.step("El pedido se ve en Mi Cuenta con su detalle", async () => {
      await client.home.header.goToAccount();
      await client.account.waitUntilReady();
      await client.account.expectOrder(order.numero, { estado: "Pendiente", total, productos: data.productos });
    });
  });

  for (const data of cases.deliveryValidation) {
    test(`CHK-02 Datos de entrega obligatorios: ${data.caso}`, async ({ sessionAs, seed, database }) => {
      const setup = cases.deliveryValidationSetup;
      const user = seed.users[setup.usuario];
      await database.setCart(user, setup.productos);
      const client = await sessionAs(user);
      await client.cart.open();

      await logger.step("Intentar comprar con datos de entrega incompletos", async () => {
        await client.cart.fillDelivery(data);
        await client.cart.checkout({ confirm: null });
      });

      await logger.step("Se muestra el error y no se crea la orden", async () => {
        await client.cart.expectError(setup.mensaje);
        await expect(client.cart.confirmDialog.dialog("Confirmar compra")).toBeHidden();
        await client.cart.expectLines(setup.productos);
        expect(await database.findOrders(user)).toHaveLength(seed.seed.orders.filter((o) => o.usuario === setup.usuario).length);
      });
    });
  }

  test("CHK-03 Stock insuficiente al confirmar: no se crea la orden y se conserva el carrito", async ({ sessionAs, seed, database }) => {
    const data = cases.insufficientStock;
    const user = seed.users[data.usuario];
    const ordersBefore = (await database.findOrders(user)).length;
    await database.setCart(user, [{ nombre: data.producto, cantidad: data.cantidad }]);

    const client = await sessionAs(user);
    await client.cart.open();
    await client.cart.expectLines([{ nombre: data.producto, cantidad: data.cantidad }]);

    await logger.step("Otra compra reduce el stock mientras el cliente revisa su carrito", () =>
      database.setStock(data.producto, data.stockTrasCompraConcurrente),
    );

    await logger.step("Confirmar la compra", async () => {
      await client.cart.fillDelivery(data.entrega);
      await client.cart.checkout({ confirm: true });
    });

    await logger.step("Se informa el stock insuficiente sin perder el carrito", async () => {
      await client.cart.expectError(data.mensaje);
      await client.cart.expectLines([{ nombre: data.producto, cantidad: data.cantidad }]);
      expect(await database.findOrders(user)).toHaveLength(ordersBefore);
      expect((await database.findProduct(data.producto)).stock).toBe(data.stockTrasCompraConcurrente);
    });
  });
});
