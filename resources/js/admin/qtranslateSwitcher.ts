const $ = jQuery;

/**
 * Copy the qtranslate language switcher to the admin bar.
 * Retries, in case qtranslate takes a while to initialize
 */
export function initQtranslateSwitcher() {
  if (!document.body.classList.contains("rhau-qtranslate-tweaks")) return;

  $(() => {
    requestAnimationFrame(moveSwitcher);
    setTimeout(moveSwitcher, 1000);
    setTimeout(moveSwitcher, 2000);
  });
}

function moveSwitcher() {
  /** Bail early if it already ran successfully */
  if ($("#wp-admin-bar-rhau-lsbs").length) return;

  const $switcher = $(".qtranxs-lang-switch-wrap:first");
  if (!$switcher.length) return;

  $('<li id="wp-admin-bar-rhau-lsbs" class="rhau-lsbs" />')
    .appendTo("#wp-admin-bar-root-default")
    .append($switcher);
}
