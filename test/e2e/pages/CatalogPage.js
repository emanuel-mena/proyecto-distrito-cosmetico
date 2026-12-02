const { expect } = require("@playwright/test");
const { BasePage } = require("./BasePage");
const { ProductGridComponent } = require("./components/ProductGridComponent");

/** Vista de colección: categorías, promociones, más vendidos y nuevos (CatalogView.vue). */
class CatalogPage extends BasePage {
  constructor(page, path = "/promociones") {
    super(page);
    this.collectionPath = path;
    this.heading = page.getByRole("main").getByRole("heading", { level: 1 });
    this.loading = page.getByText("Cargando productos...");
    this.grid = new ProductGridComponent(page.getByRole("main"));
  }

  get path() {
    return this.collectionPath;
  }

  async waitUntilReady() {
    await expect(this.heading).toBeVisible();
    await expect(this.loading).toBeHidden();
  }

  async expectHeading(title) {
    await expect(this.heading).toHaveText(title);
  }

  /** Abre el detalle del producto y lo agrega al carrito, verificando la notificación. */
  async addProductToCart(productName) {
    await this.grid.openProduct(productName);
    await this.productModal.addToCart();
    await this.toast.expectMessage("Producto agregado al carrito.");
    await this.productModal.close();
  }
}

module.exports = { CatalogPage };
