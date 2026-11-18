import { computed, onScopeDispose, ref, toValue } from 'vue';
import { useOutline } from '@/composables/useOutline.js';

const CLOSE_DELAY = 200;
const MENU_WIDTH = 300;
const DRAWER_GUTTER = 40;
const OPEN_KEYS = ['Enter', ' ', 'ArrowDown'];

/**
 * Provides the items of the drawer's outline menu and the handlers that open it on its rail. The menu opens at the
 * rail's top left when the pointer enters the rail or when Enter, Space or Down is pressed on the focused rail. Once
 * the pointer has been on the rail, the menu closes 200 ms after the pointer leaves both the rail and the menu, so moving from the rail
 * into the menu keeps it open.
 *
 * @param {() => globalThis.HTMLElement | null | undefined} scroller - Returns the element that holds the Markdown and
 *   scrolls.
 * @param {import('vue').MaybeRefOrGetter<{ show: (el: globalThis.HTMLElement, from?: globalThis.HTMLElement, at?: { x: number, y: number } | null) => void, hide: () => void, open?: boolean } | null>} menu - The
 *   `DropMenu` that lists the outline.
 * @param {import('vue').MaybeRefOrGetter<HTMLElement | { $el: HTMLElement } | null>} track - The rail's element, or its
 *   component.
 * @returns {{
 *   headings: import('vue').Ref<Array<{ text: string, level: number }>>,
 *   groups: import('vue').Ref<Array<{ label: string, file: string, items: number[] }>>,
 *   active: import('vue').Ref<number>,
 *   shown: import('vue').ComputedRef<boolean>,
 *   maxWidth: import('vue').Ref<number>,
 *   items: import('vue').ComputedRef<import('@/composables/useDropMenu.js').MenuItem[]>,
 *   pick: (key: string) => void,
 *   onPointerenter: () => void,
 *   onPointerleave: () => void,
 *   onKeydown: (e: globalThis.KeyboardEvent) => void,
 * }} The outline's headings, their groups and the index of the one in view, for the rail's marks, whether the outline has enough headings to show, the width the menu is capped at (300 px, or the drawer's width less 40 px when that is less, worked out when the menu opens), the menu's items (a heading row per group, then its headings
 *   indented by level with the one in view checked, and a separator between groups), the function that scrolls to the
 *   heading whose index in the outline is the key, and the rail's `pointerenter`, `pointerleave` and `keydown`
 *   handlers.
 */
export const useOutlineMenu = (scroller, menu, track) => {
  const { headings, groups, active, LEAST, go } = useOutline(scroller);
  const shown = computed(() => headings.value.length >= LEAST);

  const items = computed(() =>
    groups.value.flatMap((g, i) => [
      ...(i ? [{ separator: true }] : []),
      { heading: true, label: g.label, detail: g.file },
      ...g.items.map((n) => ({
        key: String(n),
        label: headings.value[n].text,
        hint: headings.value[n].text,
        indent: Math.min(Math.max(headings.value[n].level - 1, 0), 2),
        role: 'menuitemradio',
        checked: n === active.value,
      })),
    ]),
  );

  const pick = (key) => go(Number(key));

  let timer = null;

  const rail = () => {
    const t = /** @type {(HTMLElement & { $el?: HTMLElement }) | null} */ (toValue(track));
    return t?.$el ?? t;
  };

  const stopWatching = () => {
    clearTimeout(timer);
    timer = null;
    document.removeEventListener('pointerover', follow);
  };

  const scheduleClose = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      stopWatching();
      toValue(menu)?.hide();
    }, CLOSE_DELAY);
  };

  // While a pointer has the menu open, the pointer over the rail or the menu keeps it open and anywhere else closes it.
  const follow = (e) => {
    const inside = /** @type {Element} */ (e.target).closest?.('[data-popover="menu"]') || rail()?.contains(e.target);
    if (inside) {
      clearTimeout(timer);
      timer = null;
    } else if (!timer) scheduleClose();
  };

  const maxWidth = ref(MENU_WIDTH);

  const open = () => {
    const el = rail();
    if (!el) return;
    const drawer = el.closest?.('[data-drawer]');
    maxWidth.value = drawer
      ? Math.min(MENU_WIDTH, Math.round(drawer.getBoundingClientRect().width) - DRAWER_GUTTER)
      : MENU_WIDTH;
    const r = el.getBoundingClientRect();
    toValue(menu)?.show(el, el, { x: r.left, y: r.top - 4 });
  };

  const onPointerenter = () => {
    clearTimeout(timer);
    timer = null;
    if (!toValue(menu)?.open) open();
    document.addEventListener('pointerover', follow);
  };

  const onPointerleave = () => {
    if (!timer) scheduleClose();
  };

  const onKeydown = (e) => {
    if (!OPEN_KEYS.includes(e.key)) return;
    e.preventDefault();
    stopWatching();
    open();
  };

  onScopeDispose(stopWatching);

  return { headings, groups, active, shown, maxWidth, items, pick, onPointerenter, onPointerleave, onKeydown };
};
