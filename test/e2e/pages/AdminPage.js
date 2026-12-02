const { expect } = require("@playwright/test");
const { BasePage } = require("./BasePage");

/** Panel de administración: productos, categorías y órdenes (AdminView.vue). */
class AdminPage extends BasePage {
  constructor(page) {
    super(page);
    this.heading = page.getByRole("heading", { name: "Panel de Administrador" });
    this.tabs = {
      products: page.getByRole("tab", { name: "Productos" }),
      categories: page.getByRole("tab", { name: "Categorías" }),
      orders: page.getByRole("tab", { name: "Órdenes" }),
    };
    this.errorAlert = page.locator(".alert-danger");

    // Productos
    this.newProductButton = page.getByRole("button", { name: "Nuevo Producto" });
    this.productDialog = page.getByRole("dialog", { name: /Nuevo Producto|Editar Producto/ });
    this.productFields = {
      nombre: this.productDialog.getByLabel("Nombre"),
      categoria: this.productDialog.getByLabel("Categoría"),
      precio: this.productDialog.getByLabel("Precio (₡)"),
      stock: this.productDialog.getByLabel("Cantidad disponible (stock)"),
      descripcion: this.productDialog.getByLabel("Descripción"),
      disponible: this.productDialog.getByLabel("Disponible para la venta"),
    };
    this.saveProductButton = this.productDialog.getByRole("button", { name: "Guardar" });

    // Categorías
    this.categoryNameInput = page.getByLabel("Nombre de la categoría");
    this.categoryActiveCheckbox = page.getByLabel("Activa", { exact: true });
    this.addCategoryButton = page.getByRole("button", { name: "Agregar", exact: true });
  }

  get path() {
    return "/admin";
  }

  async waitUntilReady() {
    await expect(this.heading).toBeVisible();
  }

  row(text) {
    return this.page
      .getByRole("row")
      .filter({ has: this.page.getByRole("cell", { name: text, exact: true }) });
  }

  orderStatusSelect(numero) {
    return this.page.getByRole("combobox", { name: `Estado de la orden ${numero}` });
  }

  // Acciones
  async createProduct(product) {
    await this.tabs.products.click();
    await this.newProductButton.click();
    await expect(this.productDialog).toBeVisible();
    await this.productFields.nombre.fill(product.nombre);
    await this.productFields.categoria.selectOption({ label: product.categoria });
    await this.productFields.precio.fill(String(product.precio));
    await this.productFields.stock.fill(String(product.stock));
    await this.productFields.descripcion.fill(product.descripcion);
    await this.productFields.disponible.setChecked(product.disponible);
    const saved = this.page.waitForResponse(
      (response) => response.url().endsWith("/api/products") && response.request().method() === "POST",
    );
    await this.saveProductButton.click();
    expect((await saved).status()).toBe(201);
    await expect(this.productDialog).toBeHidden();
  }

  async createCategory({ nombre, activa = true }) {
    await this.tabs.categories.click();
    await this.categoryNameInput.fill(nombre);
    await this.categoryActiveCheckbox.setChecked(activa);
    const saved = this.page.waitForResponse(
      (response) => response.url().endsWith("/api/categories") && response.request().method() === "POST",
    );
    await this.addCategoryButton.click();
    expect((await saved).status()).toBe(201);
  }

  async changeOrderStatus(numero, estado) {
    await this.tabs.orders.click();
    const updated = this.page.waitForResponse(
      (response) => /\/api\/orders\/[^/]+\/status$/.test(response.url()) && response.request().method() === "PATCH",
    );
    await this.orderStatusSelect(numero).selectOption(estado);
    expect((await updated).status()).toBe(200);
  }
}

module.exports = { AdminPage };
