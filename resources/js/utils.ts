import type { AlpineComponent } from "alpinejs";

/**
 * Define an Alpine component with typed `this`
 */
export const defineComponent = <P, T>(
  function_: (parameters: P) => AlpineComponent<T>,
) => function_;

/**
 * Session storage, scoped to the current admin page
 */
export function addToStore(key: string, value: unknown) {
  sessionStorage.setItem(getStorageKey(key), JSON.stringify(value));
}

export function getFromStore<T>(key: string): T | null {
  const value = sessionStorage.getItem(getStorageKey(key));
  return value ? JSON.parse(value) : null;
}

export function removeFromStore(key: string) {
  sessionStorage.removeItem(getStorageKey(key));
}

function getStorageKey(key: string) {
  const path = window.location.pathname;
  return key + ":" + path.replace(/^\/+/g, "").split("/").join("-");
}
