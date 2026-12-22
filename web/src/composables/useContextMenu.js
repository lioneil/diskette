import { toValue } from 'vue';

/**
 * The gestures that open a context menu on a region: a right click, the Menu key and Shift+F10. A right click opens the
 * menu at the pointer and returns focus to the anchor when it closes. The keys open it under the anchor and return
 * focus to the control that had it. The menu is a `DropMenu`, the anchor the button the menu opens under.
 *
 * @param {import('vue').MaybeRefOrGetter<{ show: (el: globalThis.HTMLElement, from?: globalThis.HTMLElement, at?: { x: number, y: number } | null) => void } | null>} menu - The `DropMenu`, whose `show(el, from, at)`
 *   opens it.
 * @param {import('vue').MaybeRefOrGetter<HTMLElement | { $el: HTMLElement } | null>} anchor - The menu's button, or its
 *   component.
 * @param {string} [ignore] - A selector for parts of the region with a context menu of their own: a right click or a
 *   menu key on one, or inside it, is left to that menu.
 * @returns {{ onContextmenu: (e: MouseEvent) => void, onKeydown: (e: KeyboardEvent) => void }} The handlers for the
 *   region's `contextmenu` and `keydown` events.
 */
export const useContextMenu = (menu, anchor, ignore) => {
  /** Reads the anchor's element, whether the anchor is the element or its component. */
  const button = () => {
    const a = /** @type {(HTMLElement & { $el?: HTMLElement }) | null} */ (toValue(anchor));
    return a?.$el ?? a;
  };

  /** Checks whether the event comes from a part of the region with a context menu of its own. */
  const isIgnored = (e) => Boolean(ignore && /** @type {Element} */ (e.target).closest(ignore));

  /** Opens the menu at the pointer. */
  const onContextmenu = (e) => {
    if (isIgnored(e)) return;
    e.preventDefault();
    toValue(menu)?.show(button(), button(), { x: e.clientX, y: e.clientY });
  };

  /** Opens the menu under the anchor on the Menu key or Shift+F10. */
  const onKeydown = (e) => {
    if (e.key !== 'ContextMenu' && !(e.key === 'F10' && e.shiftKey)) return;
    if (isIgnored(e)) return;
    e.preventDefault();
    toValue(menu)?.show(button(), /** @type {HTMLElement | null} */ (document.activeElement) ?? button());
  };

  return { onContextmenu, onKeydown };
};
