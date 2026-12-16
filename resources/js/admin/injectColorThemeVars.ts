/**
 * Expose the admin color scheme's primary button colors as CSS variables
 */
export function injectColorThemeVars() {
  const button = document.createElement("a");
  button.classList.add("button", "button-primary");
  document.body.prepend(button);

  const { color, backgroundColor } = window.getComputedStyle(button);
  const { style } = document.documentElement;
  style.setProperty("--rhau-button-primary-color", color);
  style.setProperty("--rhau-button-primary-background", backgroundColor);

  button.remove();
}
