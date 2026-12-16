import { defineComponent } from "@/js/utils.js";

/**
 * Render order options for the ACF relationship field
 */
export default defineComponent(() => ({
  init() {
    const isClone = this.$root.closest(".acf-clone") !== null;
    if (!isClone) this.renderSelect();
  },

  renderSelect() {
    const $filters = this.$root.querySelector<HTMLElement>(".filters");

    if (!$filters) {
      return;
    }

    const $select = document.createElement("div");
    $select.classList.add("filter", "-order");
    $select.innerHTML = `<select data-rhau-action="order">
        <option value>Change Order</option>
        <option value="flip">Flip</option>
        <option value="alphabetically">Alphabetically</option>
      </select>`;

    $select.addEventListener("change", (e) => this.onSelectChange(e));

    $filters.appendChild($select);

    const amount = $filters.querySelectorAll(".filter").length;
    $filters.classList.remove("-f4", "-f3", "-f2", "-f1");
    $filters.style.display = "flex";
    $filters.classList.add(`-f${amount}`);
  },

  /**
   * Handler for when the select changes it's value
   */
  onSelectChange(e: Event) {
    const select = e.target as HTMLSelectElement;
    switch (select.value) {
      case "flip":
        this.flipOrder();
        break;
      case "alphabetically":
        this.alphabeticalOrder();
        break;
    }
    select.value = "";
  },

  /**
   * Get elements needed for ordering
   */
  getElements() {
    return {
      list: this.$root.querySelector(".values-list"),
      items: Array.from(
        this.$root.querySelectorAll<HTMLElement>(".values-list li"),
      ),
    };
  },

  /**
   * Invert the order of items
   * @see https://stackoverflow.com/a/50948447/586823
   */
  flipOrder() {
    const { list, items } = this.getElements();
    list?.append(...items.reverse());
  },

  /**
   * Order items alphabetically
   */
  alphabeticalOrder() {
    const { list, items } = this.getElements();
    list?.append(
      ...items.sort((a, b) => a.innerText.localeCompare(b.innerText)),
    );
  },
}));
