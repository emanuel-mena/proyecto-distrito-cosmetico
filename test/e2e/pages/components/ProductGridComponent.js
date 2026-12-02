const { expect } = require("@playwright/test");

/** Grilla de tarjetas de producto (ProductGrid.vue / ProductCard.vue). */
class ProductGridComponent {
  constructor(root) {
    this.root = root;
    this.cards = root.locator(".product-card");
    this.names = root.locator(".product-name");
    this.emptyState = root.getByRole("heading", { name: "No encontramos productos" });
  }

  card(productName) {
    return this.root.getByRole("button", { name: `Ver ${productName}`, exact: true });
  }

  async openProduct(productName) {
    await this.card(productName).click();
  }

  /** Verifica exactamente qué productos muestra la grilla (orden indiferente). */
  async expectProducts(productNames) {
    if (productNames.length === 0) {
      // En inicio hay una grilla por sección; cada una muestra su propio estado vacío.
      await expect(this.emptyState.first()).toBeVisible();
      await expect(this.cards).toHaveCount(0);
      return;
    }
    await expect(this.names).toHaveText(productNames.map(() => /.+/));
    const shown = await this.names.allTextContents();
    expect(shown.map((name) => name.trim()).sort()).toEqual([...productNames].sort());
  }

  async expectOutOfStockBadge(productName) {
    await expect(this.card(productName).locator(".product-stock-badge")).toHaveText("Agotado");
  }
}

module.exports = { ProductGridComponent };
