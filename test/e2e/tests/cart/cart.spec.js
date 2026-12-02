const { test, expect, loadData, logger } = require("../../fixtures/test");

const cases = loadData("cart");

test.describe("Carrito de compras", () => {
  test("CART-01 Un invitado agrega un producto y el carrito persiste al recargar", async ({ pages, seed }) => {
    const data = cases.guestAdd;
    const product = seed.products[data.producto];
    const catalog = pages.catalog(data.categoria);
    await catalog.open();
    await catalog.header.expectCartCount(0);

    await logger.step(`Agregar "${data.producto}" desde su detalle`, async () => {
      await catalog.grid.openProduct(data.producto);
      await catalog.productModal.addToCart();
      await catalog.toast.expectMessage(data.mensaje, "success");
      await catalog.productModal.close();
    });

    await logger.step("El contador del carrito se actualiza", () => catalog.header.expectCartCount(1));

    await logger.step("Navegar al carrito desde el encabezado", async () => {
      await catalog.header.goToCart();
      await pages.cart.expectAt("/carrito");
      await pages.cart.expectLines([{ nombre: data.producto, cantidad: 1 }]);
      await pages.cart.expectSummary({ count: 1, total: product.precio });
    });

    await logger.step("El carrito del invitado sobrevive a la recarga", async () => {
      await pages.cart.reload();
      await pages.cart.expectLines([{ nombre: data.producto, cantidad: 1 }]);
      await pages.cart.header.expectCartCount(1);
    });

    await logger.step("Un invitado no ve datos de entrega", async () => {
      await expect(pages.cart.phoneInput).toBeHidden();
    });
  });

  test("CART-02 Las cantidades recalculan totales y no superan el stock", async ({ pages, seed }) => {
    const data = cases.quantityLimit;
    const price = seed.products[data.producto].precio;
    const catalog = pages.catalog(data.categoria);
    await catalog.open();
    await catalog.addProductToCart(data.producto);
    await pages.cart.open();

    await logger.step(`Aumentar hasta el stock disponible (${data.stock})`, async () => {
      for (let quantity = 1; quantity < data.stock; quantity += 1) {
        await pages.cart.increase(data.producto);
      }
      await pages.cart.expectLineSubtotal(data.producto, price * data.stock);
      await pages.cart.expectSummary({ count: data.stock, total: price * data.stock });
    });

    await logger.step("El botón + se deshabilita al llegar al stock", async () => {
      await expect(pages.cart.increaseButton(data.producto)).toBeDisabled();
    });

    await logger.step("Disminuir una unidad recalcula el total", async () => {
      await pages.cart.decrease(data.producto);
      await pages.cart.expectLineSubtotal(data.producto, price * (data.stock - 1));
      await pages.cart.expectSummary({ count: data.stock - 1, total: price * (data.stock - 1) });
      await pages.cart.header.expectCartCount(data.stock - 1);
    });
  });

  test("CART-03 Eliminar un producto y vaciar el carrito persistente", async ({ sessionAs, seed, database }) => {
    const data = cases.removeAndClear;
    const user = seed.users.cliente;
    await database.setCart(user, data.productos);
    const client = await sessionAs(user);
    await client.cart.open();
    await client.cart.expectLines(data.productos);

    const remaining = data.productos.filter((line) => line.nombre !== data.eliminar);
    await logger.step(`Eliminar "${data.eliminar}"`, async () => {
      await client.cart.remove(data.eliminar);
      await client.cart.expectLines(remaining);
      const total = remaining.reduce((sum, line) => sum + seed.products[line.nombre].precio * line.cantidad, 0);
      await client.cart.expectSummary({ count: remaining.reduce((sum, l) => sum + l.cantidad, 0), total });
      await expect.poll(() => database.getCartLines(user)).toEqual(remaining);
    });

    await logger.step("Cancelar el vaciado conserva los productos", async () => {
      await client.cart.clearButton.click();
      await client.cart.confirmDialog.cancel("Vaciar carrito");
      await client.cart.expectLines(remaining);
    });

    await logger.step("Confirmar el vaciado deja el carrito vacío", async () => {
      await client.cart.clear();
      await client.cart.toast.expectMessage(data.mensajeVacio, "info");
      await client.cart.expectEmpty();
      await client.cart.header.expectCartCount(0);
      await expect.poll(() => database.getCartLines(user)).toEqual([]);
    });
  });

  test("CART-04 El invitado debe iniciar sesión para comprar y conserva su carrito", async ({ page, pages, seed, database }) => {
    const data = cases.guestCheckout;
    const user = seed.users[data.usuario];
    const catalog = pages.catalog(data.categoria);
    await catalog.open();
    await catalog.addProductToCart(data.producto);
    await pages.cart.open();

    await logger.step("Finalizar compra como invitado", async () => {
      await pages.cart.checkout({ confirm: null });
      await pages.cart.toast.expectMessage(data.mensaje, "info");
      await pages.login.expectAt(/\/login\?redirect=/);
      expect(new URL(page.url()).searchParams.get("redirect")).toBe("/carrito");
    });

    await logger.step("Iniciar sesión", () => pages.login.login(user.correo, user.password));

    await logger.step("Regresa al carrito con el producto fusionado en su cuenta", async () => {
      await pages.cart.expectAt("/carrito");
      await pages.cart.expectLines([{ nombre: data.producto, cantidad: 1 }]);
      await expect(pages.cart.phoneInput).toBeVisible();
      await expect.poll(() => database.getCartLines(user)).toEqual([{ nombre: data.producto, cantidad: 1 }]);
      expect(await page.evaluate(() => localStorage.getItem("dcGuestCartV2"))).toBeNull();
    });
  });
});
