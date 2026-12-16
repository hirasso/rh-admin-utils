import { knipConfig } from "boring-bundler/knip";

export default knipConfig({
  playwright: {
    config: "tests/e2e/playwright.config.ts",
    /** matched by the "setup" project's regex, which knip can't read */
    entry: ["tests/e2e/tests/**/*.{test,setup}.ts"],
  },
  /** build output and third-party code */
  ignore: ["assets/**", "vendor-prefixed/**"],
  /** system tools */
  ignoreBinaries: ["composer", "jq"],
});
