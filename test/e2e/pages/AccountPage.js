const { expect } = require("@playwright/test");
const { BasePage } = require("./BasePage");
const { parseAmount } = require("../utils/money");

/** Mi Cuenta: datos personales e historial de pedidos (AccountView.vue). */
class AccountPage extends BasePage {
  constructor(page) {
    super(page);
    // El nombre acota el saludo: mientras la vista (carga diferida) se descarga, la
    // página anterior sigue visible y sus tarjetas de producto también son <h3>.
    this.greeting = page.getByRole("main").getByRole("heading", { level: 3, name: /^Hola,/ });
    this.ordersPanel = page
      .locator(".card")
      .filter({ has: page.getByRole("heading", { name: "Mis Pedidos" }) });
    this.orderCards = this.ordersPanel.locator(".card");
    this.noOrders = page.getByRole("heading", { name: "Aún no has realizado compras" });
    this.logoutButton = page.getByRole("button", { name: "Cerrar Sesión" });
  }

  get path() {
    return "/mi-cuenta";
  }

  async waitUntilReady() {
    await expect(this.greeting).toBeVisible();
    await expect(this.page.getByText("Cargando pedidos...")).toBeHidden();
  }

  personalInfo(label) {
    return this.page.locator("p", { has: this.page.locator("strong", { hasText: label }) });
  }

  orderCard(numero) {
    return this.orderCards.filter({
      has: this.page.getByRole("heading", { name: numero, exact: true }),
    });
  }

  async logout() {
    await this.logoutButton.click();
  }

  async expectUser({ nombre, correo }) {
    await expect(this.greeting).toContainText(`Hola, ${nombre.split(" ")[0]}`);
    await expect(this.personalInfo("Nombre")).toContainText(nombre);
    await expect(this.personalInfo("Correo")).toContainText(correo);
  }

  async expectOrder(numero, { estado, total, productos = [] }) {
    const card = this.orderCard(numero);
    await expect(card).toBeVisible();
    if (estado) await expect(card.locator(".badge")).toHaveText(estado);
    for (const { nombre, cantidad } of productos) {
      await expect(card).toContainText(`${cantidad} × ${nombre}`);
    }
    if (total !== undefined) {
      const totalText = await card.locator("strong").last().textContent();
      expect(parseAmount(totalText)).toBe(total);
    }
  }
}

module.exports = { AccountPage };
