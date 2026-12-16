import { addToStore, getFromStore, removeFromStore } from "@/js/utils.js";

const $ = jQuery;

/**
 * Keep the scroll position and open ACF field objects when saving a post
 */
export function persistFormState() {
  $("form#post").one("submit", () => {
    saveOpenAcfFieldObjects();
    addToStore("scrollTop", $(document).scrollTop());
  });

  $(() => {
    reopenSavedAcfFieldObjects();
    restoreScrollTop();
  });
}

function restoreScrollTop() {
  const scrollTop = getFromStore<number>("scrollTop");
  if (scrollTop) $(document).scrollTop(scrollTop);
  removeFromStore("scrollTop");
}

function saveOpenAcfFieldObjects() {
  const { acf } = window;
  if (typeof acf?.getFieldObjects !== "function") return;

  const openFieldObjects: string[] = [];
  try {
    for (const fieldObject of acf.getFieldObjects()) {
      if (!fieldObject.isOpen()) continue;
      /** disable close function */
      fieldObject.close = () => {};
      openFieldObjects.push(fieldObject.getKey());
    }
  } catch (e) {
    console.warn(e);
  }
  addToStore("open-acf-field-objects", openFieldObjects);
}

function reopenSavedAcfFieldObjects() {
  const { acf } = window;
  if (typeof acf?.getFieldObjects !== "function") return;

  const openObjects = getFromStore<string[]>("open-acf-field-objects");
  if (!openObjects) return;

  try {
    for (const key of openObjects) {
      const fieldObject = acf.getFieldObject(key);
      const $settings = fieldObject.$el.children(".settings");
      /** copied from acf-field-group.js */
      fieldObject.$el.addClass("open");
      $settings.css({ display: "block" });
      acf.doAction("open_field_object", fieldObject);
      fieldObject.trigger("openFieldObject");
      acf.doAction("show", $settings);
    }
  } catch (e) {
    console.warn(e);
  }
  removeFromStore("open-acf-field-objects");
}
