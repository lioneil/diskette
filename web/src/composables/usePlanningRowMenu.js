import { onScopeDispose, ref, shallowRef } from 'vue';

// One menu serves every row: the component that holds it registers its ref, and a row opens it for its ticket.
const registered = shallowRef(null);
const current = ref('');

/**
 * The one menu of a Planning row, opened from a row's actions button, a right click, the Menu key or Shift+F10: which
 * ticket it is for, the registration of the component that holds it, and the ways a row opens it and asks whether it
 * is open for it. The items and the picks are in `usePlanningRowMenuItems`, which only the menu itself reads, so a row
 * builds nothing else.
 *
 * @param {import('vue').Ref<{ show: (el: globalThis.HTMLElement, from?: globalThis.HTMLElement, at?: { x: number, y: number } | null) => Promise<void>, open: boolean } | null> | null} [menu] - The ref of the `DropMenu`, given by
 *   the component that holds the menu so rows can open it.
 * @returns {{
 *   current: import('vue').Ref<string>,
 *   register: (menu: import('vue').Ref<{ show: (el: globalThis.HTMLElement, from?: globalThis.HTMLElement, at?: { x: number, y: number } | null) => Promise<void>, open: boolean } | null>) => void,
 *   showFor: (code: string, el: HTMLElement, opener?: HTMLElement, at?: { x: number, y: number } | null) => void,
 *   toggleFor: (code: string, el: HTMLElement) => void,
 *   menuFor: (code: string) => { show: (el: HTMLElement, opener?: HTMLElement, at?: { x: number, y: number } | null) => void },
 *   isOpenFor: (code: string) => boolean,
 * }} The code the menu is for, the registration of the menu component, and the ways a row opens the menu and asks
 *   whether it is open for it.
 */
export const usePlanningRowMenu = (menu = null) => {
  const register = (menu) => {
    registered.value = menu;
    onScopeDispose(() => {
      if (registered.value === menu) registered.value = null;
    });
  };

  const showFor = (code, el, opener = el, at = null) => {
    current.value = code;
    registered.value?.value?.show(el, opener, at);
  };

  const isOpenFor = (code) => current.value === code && registered.value?.value?.open === true;

  const toggleFor = (code, el) => {
    if (isOpenFor(code)) registered.value.value.hide();
    else showFor(code, el);
  };

  if (menu) register(menu);

  const menuFor = (code) => ({ show: (el, opener, at) => showFor(code, el, opener, at) });

  return { current, register, showFor, toggleFor, menuFor, isOpenFor };
};
