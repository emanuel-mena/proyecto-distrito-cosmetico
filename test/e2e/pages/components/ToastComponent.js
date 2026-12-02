const { expect } = require("@playwright/test");

/** Notificaciones temporales (AppFeedback.vue). Desaparecen solas a los 3,6 s. */
class ToastComponent {
  constructor(page) {
    this.region = page.locator(".toast-region");
  }

  message(text) {
    return this.region.locator(".app-toast", { hasText: text });
  }

  async expectMessage(text, type = "success") {
    const toast = this.message(text);
    await expect(toast).toBeVisible();
    await expect(toast).toHaveClass(new RegExp(`app-toast--${type}`));
  }
}

module.exports = { ToastComponent };
