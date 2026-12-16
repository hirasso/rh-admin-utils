import { defineConfig, sass } from "boring-bundler";

export default defineConfig({
  input: [
    "resources/js/admin.ts",
    "resources/js/environment-links.ts",
    "resources/js/tinymce-plugins.ts",
    "resources/scss/login.scss",
  ],
  outDir: "assets",
  format: "iife",
  refresh: ["*.php", "src/**/*.php"],
  plugins: [sass()],
});
