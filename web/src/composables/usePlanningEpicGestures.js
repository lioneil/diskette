import { toValue } from 'vue';
import { useContextMenu } from '@/composables/useContextMenu.js';

/**
 * The gestures that ask for an epic's menu: a right click, the Menu key and Shift+F10. Each emits `menu` with the
 * epic's code, the element the menu opens under and the element that gets focus back.
 *
 * @param {import('vue').MaybeRefOrGetter<string>} code - The epic's code.
 * @param {(e: 'menu', code: string, el: HTMLElement, opener?: HTMLElement, at?: { x: number, y: number } | null) => void} emit - The
 *   epic's emit.
 * @param {import('vue').Ref<HTMLElement | { $el: HTMLElement } | null>} anchor - The epic's actions button.
 * @returns {{ onContextmenu: (e: MouseEvent) => void, onKeydown: (e: KeyboardEvent) => void }} The handlers for the
 *   epic's `contextmenu` and `keydown` events.
 */
export const usePlanningEpicGestures = (code, emit, anchor) =>
  useContextMenu({ show: (el, from, at) => emit('menu', toValue(code), el, from, at) }, anchor);
