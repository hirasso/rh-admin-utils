import { defineComponent } from "@/js/utils.js";

type InputType = "password" | "text";

export default defineComponent(() => ({
  input: null as HTMLInputElement | null,

  inputType: "password" as InputType,
  value: "",
  defaultCopyText: "Copy",
  copyText: "",

  get copySupported() {
    return window.navigator.clipboard != null;
  },

  get toggleText() {
    return this.inputType === "password" ? "Reveal" : "Hide";
  },

  init() {
    this.copyText = this.defaultCopyText;
    this.input =
      this.$el
        .closest(".acf-input")
        ?.querySelector<HTMLInputElement>(".acf-input-wrap input") ?? null;
    if (!this.input) return;

    this.value = this.input.value;
    this.input.addEventListener("input", () => this.onInput());
    this.$refs.toggle?.addEventListener("click", (e) => this.onToggleClick(e));
    this.$refs.generator?.addEventListener("click", (e) =>
      this.onGeneratorClick(e),
    );

    this.$watch("inputType", () => this.inputTypeWatcher());
    this.$watch("value", () => this.valueWatcher());
  },

  valueWatcher() {
    this.copyText = this.defaultCopyText;
  },

  onInput() {
    this.value = this.input?.value ?? "";
  },

  inputTypeWatcher() {
    if (this.input) this.input.type = this.inputType;
  },

  onToggleClick(e: Event) {
    e.preventDefault();
    this.inputType = this.inputType === "password" ? "text" : "password";
  },

  onCopyClick() {
    window.navigator.clipboard.writeText(this.value);
    this.copyText = "Copied!";
  },

  onGeneratorClick(e: Event) {
    e.preventDefault();
    this.inputType = "text";
    this.value = this.generatePassword();
    if (this.input) this.input.value = this.value;
  },

  generatePassword() {
    const length = 12;
    const charset =
      "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ01234567895!#.?";
    let result = "";
    for (let i = 0; i < length; ++i) {
      result += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    return result;
  },
}));
