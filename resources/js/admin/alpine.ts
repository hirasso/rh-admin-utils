import Alpine from "alpinejs";
import mask from "@alpinejs/mask";

import ACFPasswordUtilities from "@/alpinejs/components/ACFPasswordUtilities/ACFPasswordUtilities.js";
import ACFCodeField from "@/alpinejs/components/ACFCodeField/ACFCodeField.js";
import ACFRelationshipField from "@/alpinejs/components/ACFRelationshipField/ACFRelationshipField.js";
import ACFTextField from "@/alpinejs/components/ACFTextField/ACFTextField.js";

export function initAlpine() {
  Alpine.plugin(mask);
  Alpine.prefix("rhau-x-");

  Alpine.data("ACFPasswordUtilities", ACFPasswordUtilities);
  Alpine.data("ACFCodeField", ACFCodeField);
  Alpine.data("ACFRelationshipField", ACFRelationshipField);
  Alpine.data("ACFTextField", ACFTextField);

  Alpine.start();
}
