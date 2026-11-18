import { computed } from 'vue';

/**
 * The handle a component that wraps a `DropMenu` exposes, so its parent opens and closes the menu as it would the
 * `DropMenu` itself.
 *
 * @param {import('vue').Ref<{ show: (el: globalThis.HTMLElement, from?: globalThis.HTMLElement, at?: { x: number, y: number } | null) => Promise<void>, hide: () => void, open: boolean } | null>} menu - The
 *   template ref of the wrapped `DropMenu`.
 * @returns {{
 *   show: (el: globalThis.HTMLElement, from?: globalThis.HTMLElement, at?: { x: number, y: number } | null) => Promise<void> | undefined,
 *   hide: () => void,
 *   open: import('vue').ComputedRef<boolean>,
 * }} The functions that open and close the menu, and whether it is open.
 */
export const useDropMenuHandle = (menu) => ({
  show: (el, from, at) => menu.value?.show(el, from, at),
  hide: () => menu.value?.hide(),
  open: computed(() => menu.value?.open === true),
});
