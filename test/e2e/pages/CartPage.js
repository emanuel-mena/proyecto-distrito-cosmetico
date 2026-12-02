const { expect } = require("@playwright/test");
const { BasePage } = require("./BasePage");
const { parseAmount } = require("../utils/money");

/** Carrito y finalización de compra (CartView.vue). */
class CartPage extends BasePage {
  constructor(page) {
    super(page);
    this.heading = page.getByRole("heading", { name: "Mi carrito", level: 1 });
    this.lines = page.locator("article.cart-line");
    this.emptyState = page.getByRole("heading", { name: "Tu carrito está esperando" });
    this.summary = page.locator("aside.cart-summary");
    this.summaryCount = this.summary.locator(".summary-row").first().locator("span").last();
    this.summaryTotal = this.summary.locator(".summary-total strong");
    this.phoneInput = page.getByLabel("Teléfono");
    this.addressInput = page.getByLabel("Dirección de entrega");
    this.errorBanner = this.summary.locator(".app-status-banner--danger");
    this.checkoutButton = page.getByRole("button", { name: /Finalizar compra|Procesando/ });
    this.clearButton = page.getByRole("button", { name: "Vaciar carrito" });
    this.continueShoppingLink = page.getByRole("link", { name: "Seguir comprando" });
  }

  get path() {
    return "/carrito";
  }

  async waitUntilReady() {
    await expect(this.heading).toBeVisible();
  }

  line(productName) {
    return this.lines.filter({
      has: this.page.getByRole("heading", { name: productName, exact: true }),
    });
  }

  quantity(productName) {
    return this.line(productName).getByLabel(`Cantidad de ${productName}`, { exact: true });
  }

  increaseButton(productName) {
    return this.page.getByRole("button", { name: `Aumentar cantidad de ${productName}`, exact: true });
  }

  decreaseButton(productName) {
    return this.page.getByRole("button", { name: `Disminuir cantidad de ${productName}`, exact: true });
  }

  // Acciones
  async increase(productName) {
    const current = Number(await this.quantity(productName).textContent());
    await this.increaseButton(productName).click();
    await expect(this.quantity(productName)).toHaveText(String(current + 1));
  }

  async decrease(productName) {
    const current = Number(await this.quantity(productName).textContent());
    await this.decreaseButton(productName).click();
    if (current > 1) await expect(this.quantity(productName)).toHaveText(String(current - 1));
  }

  async remove(productName) {
    await this.page.getByRole("button", { name: `Eliminar ${productName}`, exact: true }).click();
    await expect(this.line(productName)).toHaveCount(0);
  }

  async clear() {
    await this.clearButton.click();
    await this.confirmDialog.accept("Vaciar carrito", "Sí, vaciar");
  }

  async fillDelivery({ telefono, direccion }) {
    await this.phoneInput.fill(telefono);
    await this.addressInput.fill(direccion);
  }

  /** Pulsa "Finalizar compra" y resuelve el diálogo de confirmación si aparece. */
  async checkout({ confirm = true } = {}) {
    await this.checkoutButton.click();
    if (confirm === null) return;
    if (confirm) await this.confirmDialog.accept("Confirmar compra", "Confirmar pedido");
    else await this.confirmDialog.cancel("Confirmar compra");
  }

  // Verificaciones
  async expectLines(expected) {
    await expect(this.lines).toHaveCount(expected.length);
    for (const { nombre, cantidad } of expected) {
      await expect(this.quantity(nombre)).toHaveText(String(cantidad));
    }
  }

  async expectLineSubtotal(productName, amount) {
    const subtotal = this.line(productName).locator(".cart-line-total strong");
    await expect.poll(async () => parseAmount(await subtotal.textContent())).toBe(amount);
  }

  async expectSummary({ count, total }) {
    await expect(this.summaryCount).toHaveText(String(count));
    await expect.poll(async () => parseAmount(await this.summaryTotal.textContent())).toBe(total);
  }

  async expectEmpty() {
    await expect(this.emptyState).toBeVisible();
    await expect(this.lines).toHaveCount(0);
  }

  async expectError(message) {
    await expect(this.errorBanner).toHaveText(message);
  }
}

module.exports = { CartPage };
