const { expect } = require("@playwright/test");
const { BasePage } = require("./BasePage");

/** Acceso: pestañas de inicio de sesión y registro (LoginView.vue). */
class LoginPage extends BasePage {
  constructor(page) {
    super(page);
    this.loginTab = page.getByRole("tab", { name: "Iniciar Sesión" });
    this.registerTab = page.getByRole("tab", { name: "Registrarse" });
    this.statusBanner = page.locator(".auth-card .app-status-banner");
    this.backToStoreLink = page.getByRole("link", { name: "Volver a la tienda" });

    // Formulario de login
    this.loginFields = {
      correo: page.getByLabel("Correo electrónico"),
      password: page.getByLabel("Contraseña", { exact: true }),
    };
    this.loginButton = page.getByRole("button", { name: "Iniciar Sesión" });

    // Formulario de registro
    this.registerFields = {
      nombre: page.getByLabel("Nombre completo"),
      correo: page.getByLabel("Correo electrónico"),
      password: page.getByLabel("Contraseña", { exact: true }),
      confirmacion: page.getByLabel("Confirmar contraseña"),
    };
    this.registerButton = page.getByRole("button", { name: "Crear cuenta" });
  }

  get path() {
    return "/login";
  }

  async waitUntilReady() {
    await expect(this.loginTab).toBeVisible();
  }

  async login(correo, password) {
    await this.loginTab.click();
    await this.loginFields.correo.fill(correo);
    await this.loginFields.password.fill(password);
    await this.loginButton.click();
  }

  async register({ nombre, correo, password, confirmacion = password }) {
    await this.registerTab.click();
    await this.registerFields.nombre.fill(nombre);
    await this.registerFields.correo.fill(correo);
    await this.registerFields.password.fill(password);
    await this.registerFields.confirmacion.fill(confirmacion);
    await this.registerButton.click();
  }

  async expectBanner(text, type) {
    await expect(this.statusBanner).toBeVisible();
    await expect(this.statusBanner).toHaveText(text);
    if (type) await expect(this.statusBanner).toHaveClass(new RegExp(`app-status-banner--${type}`));
  }

  /**
   * Verifica que exactamente los campos indicados estén marcados como inválidos
   * y muestren su mensaje; el resto del formulario debe seguir válido.
   */
  async expectFieldErrors(fields, errors) {
    for (const [field, input] of Object.entries(fields)) {
      if (errors[field]) {
        await expect(input).toHaveClass(/is-invalid/);
        await expect(input.locator("xpath=following-sibling::div[contains(@class,'invalid-feedback')]")).toHaveText(errors[field]);
      } else {
        await expect(input).not.toHaveClass(/is-invalid/);
      }
    }
  }

  async expectActiveTab(tab) {
    await expect(tab === "register" ? this.registerTab : this.loginTab).toHaveAttribute("aria-selected", "true");
  }
}

module.exports = { LoginPage };
