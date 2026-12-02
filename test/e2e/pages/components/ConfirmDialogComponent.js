const { expect } = require("@playwright/test");

/** Diálogo de confirmación de la aplicación (feedback.confirm en AppFeedback.vue). */
class ConfirmDialogComponent {
  constructor(page) {
    this.page = page;
  }

  dialog(title) {
    return this.page.getByRole("dialog", { name: title });
  }

  async expectOpen(title, messageFragment) {
    const dialog = this.dialog(title);
    await expect(dialog).toBeVisible();
    if (messageFragment) await expect(dialog).toContainText(messageFragment);
    return dialog;
  }

  async accept(title, confirmLabel) {
    const dialog = await this.expectOpen(title);
    await dialog.getByRole("button", { name: confirmLabel, exact: true }).click();
    await expect(dialog).toBeHidden();
  }

  async cancel(title) {
    const dialog = await this.expectOpen(title);
    await dialog.getByRole("button", { name: "Cancelar", exact: true }).click();
    await expect(dialog).toBeHidden();
  }
}

module.exports = { ConfirmDialogComponent };
