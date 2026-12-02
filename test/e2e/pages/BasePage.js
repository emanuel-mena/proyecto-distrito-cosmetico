const { expect } = require("@playwright/test");
const { HeaderComponent } = require("./components/HeaderComponent");
const { ToastComponent } = require("./components/ToastComponent");
const { ConfirmDialogComponent } = require("./components/ConfirmDialogComponent");
const { ProductModalComponent } = require("./components/ProductModalComponent");

/** Comportamiento común a todas las páginas de la SPA. */
class BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.header = new HeaderComponent(page);
    this.toast = new ToastComponent(page);
    this.confirmDialog = new ConfirmDialogComponent(page);
    this.productModal = new ProductModalComponent(page);
  }

  /** Ruta relativa a baseURL; cada página la define. */
  get path() {
    return "/";
  }

  async open(path = this.path) {
    await this.page.goto(path);
    await this.waitUntilReady();
  }

  /** Espera explícita a que la vista esté lista; cada página la especializa. */
  async waitUntilReady() {}

  async expectAt(pathOrRegex = this.path) {
    await expect(this.page).toHaveURL(
      pathOrRegex instanceof RegExp ? pathOrRegex : new RegExp(`${escapeRegex(pathOrRegex)}$`),
    );
  }

  async expectTitle(title) {
    await expect(this.page).toHaveTitle(title);
  }

  async reload() {
    await this.page.reload();
    await this.waitUntilReady();
  }
}

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

module.exports = { BasePage, escapeRegex };
