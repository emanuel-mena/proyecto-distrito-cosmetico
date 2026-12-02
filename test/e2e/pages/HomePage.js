const { expect } = require("@playwright/test");
const { BasePage } = require("./BasePage");
const { ProductGridComponent } = require("./components/ProductGridComponent");

class HomePage extends BasePage {
  constructor(page) {
    super(page);
    this.promoBanners = page.getByRole("region", { name: "Promociones destacadas" });
    this.allProducts = new ProductGridComponent(page.getByRole("main"));
  }

  get path() {
    return "/";
  }

  section(title) {
    const root = this.page
      .locator("section.home-product-section")
      .filter({ has: this.page.getByRole("heading", { name: title, exact: true }) });
    return { root, grid: new ProductGridComponent(root) };
  }

  async waitUntilReady() {
    await expect(this.header.root).toBeVisible();
    await expect(this.allProducts.cards.first()).toBeVisible();
  }
}

module.exports = { HomePage };
