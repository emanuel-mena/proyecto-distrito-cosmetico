const { expect } = require("@playwright/test");
const { parseAmount } = require("../../utils/money");

/** Modal de detalle de producto (ProductModal.vue). */
class ProductModalComponent {
  constructor(page) {
    this.dialog = page.getByRole("dialog", { name: "Detalle del producto" });
    this.name = this.dialog.getByRole("heading", { level: 3 });
    this.category = this.dialog.locator(".product-category");
    this.price = this.dialog.locator(".product-modal-price");
    this.availability = this.dialog.locator(".availability-pill");
    this.addToCartButton = this.dialog.getByRole("button", { name: "Agregar al carrito" });
    this.closeButton = this.dialog.getByRole("button", { name: "Cerrar" });
  }

  async expectProduct({ nombre, categoria, precio, disponibilidad }) {
    await expect(this.dialog).toBeVisible();
    await expect(this.name).toHaveText(nombre);
    if (categoria) await expect(this.category).toHaveText(categoria);
    if (disponibilidad) await expect(this.availability).toHaveText(disponibilidad);
    if (precio !== undefined) expect(parseAmount(await this.price.textContent())).toBe(precio);
  }

  async addToCart() {
    await expect(this.addToCartButton).toBeEnabled();
    await this.addToCartButton.click();
  }

  async close() {
    await this.closeButton.click();
    await expect(this.dialog).toBeHidden();
  }
}

module.exports = { ProductModalComponent };
