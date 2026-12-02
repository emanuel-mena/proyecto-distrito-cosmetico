const { expect } = require("@playwright/test");

/**
 * Encabezado de escritorio (AppHeader.vue). La versión móvil queda oculta con
 * el viewport de escritorio, y los localizadores por rol la excluyen.
 */
class HeaderComponent {
  constructor(page) {
    this.page = page;
    // Localizadores
    this.root = page.getByRole("banner");
    this.logoLink = this.root.getByRole("link", { name: "Logo Distrito Cosmético" });
    this.searchInput = this.root.getByRole("searchbox", { name: "Buscar productos" });
    this.currencySelect = this.root.getByRole("combobox", { name: "Seleccionar moneda" });
    this.cartLink = this.root.getByRole("link", { name: "Mi carrito" });
    this.cartBadge = this.cartLink.locator(".cart-count");
    this.accountLink = this.root.locator(".user-pill");
    this.greeting = this.root.locator(".user-name");
    this.adminLink = this.root.getByRole("link", { name: "Admin", exact: true });
    this.navigation = page.getByRole("navigation", { name: "Navegación principal" });
  }

  navLink(label) {
    return this.navigation.getByRole("link", { name: label, exact: true });
  }

  // Acciones
  async goToCategory(label) {
    await this.navLink(label).click();
  }

  async goToCart() {
    await this.cartLink.click();
  }

  async goToAccount() {
    await this.accountLink.click();
  }

  /**
   * Escribe el término y espera la búsqueda que la SPA envía a la API tras su
   * debounce de 300 ms. La SPA filtra primero en memoria y luego reemplaza la
   * lista con la respuesta del servidor, así que se espera a que esa respuesta
   * termine y a que el navegador pinte el siguiente frame.
   */
  async search(term) {
    const searchRequest = this.page.waitForRequest((request) =>
      request.url().includes("/api/products?search="),
    );
    await this.searchInput.fill(term);
    const response = await (await searchRequest).response();
    await response?.finished();
    await this.page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
  }

  async selectCurrency(code) {
    await this.currencySelect.selectOption(code);
  }

  // Verificaciones reutilizables
  async expectGreeting(firstName) {
    await expect(this.greeting).toHaveText(`Hola, ${firstName}`);
  }

  async expectCartCount(count) {
    if (count === 0) await expect(this.cartBadge).toBeHidden();
    else await expect(this.cartBadge).toHaveText(String(count));
  }
}

module.exports = { HeaderComponent };
