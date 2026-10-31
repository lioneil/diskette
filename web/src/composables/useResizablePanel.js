import { computed, onScopeDispose, ref, toValue } from 'vue';

/**
 * @typedef {object} ResizablePanel
 * @property {import('vue').ComputedRef<number>} width - The width in pixels, kept inside the minimum and the maximum.
 * @property {import('vue').Ref<number>} wanted - The width last asked for, before the window or the reserve clamps it.
 * @property {import('vue').ComputedRef<number>} max - The widest the panel can be right now.
 * @property {number} min - The narrowest the panel can be.
 * @property {number} initial - The width a double click resets to.
 * @property {import('vue').Ref<boolean>} dragging - Whether a drag is under way.
 * @property {(e: PointerEvent) => void} onDown - Starts a drag from the handle.
 * @property {(e: PointerEvent) => void} onMove - Follows the pointer while dragging.
 * @property {() => void} onUp - Ends the drag and saves the width.
 * @property {(e: KeyboardEvent) => void} onResizeKey - Steps the width with the arrows, Home and End.
 * @property {(w: number, save?: boolean) => void} setWidth - Sets the width, and saves it when asked.
 */

/**
 * The width of a panel with a draggable handle. Dragging the handle left widens the panel, and with focus the arrow
 * keys step it. The width is kept in this browser.
 *
 * @param {object} options - The panel's limits.
 * @param {string} options.storageKey - The browser storage key the width is saved under.
 * @param {number} options.min - The narrowest the panel can be.
 * @param {number} options.initial - The width with nothing saved, and the one a double click resets to.
 * @param {number} options.gap - The space kept free at the window's left.
 * @param {import('vue').MaybeRefOrGetter<number>} [options.reserve] - The room another panel takes, taken off the maximum.
 * @returns {ResizablePanel} The width, its limits and the handle's listeners.
 */
export const useResizablePanel = ({ storageKey, min, initial, gap, reserve = 0 }) => {
  /** Reads the saved width, or the initial one when nothing valid is saved or storage is blocked. */
  const stored = () => {
    try {
      return Number(localStorage.getItem(storageKey)) || initial;
    } catch {
      return initial;
    }
  };

  const viewport = ref(window.innerWidth);
  const max = computed(() => Math.max(min, viewport.value - gap - toValue(reserve)));
  const wanted = ref(stored());
  const width = computed(() => Math.round(Math.max(min, Math.min(max.value, wanted.value))));
  const dragging = ref(false);
  let startX = 0;
  let startWidth = 0;

  /** Sets the width inside the limits, and saves it when asked. Blocked storage keeps the width until the page closes. */
  const setWidth = (w, save = false) => {
    wanted.value = Math.max(min, Math.min(max.value, w));
    if (!save) return;
    try {
      localStorage.setItem(storageKey, String(width.value));
    } catch {
      // Storage is unavailable, so the width lasts until the page closes.
    }
  };

  /** Records where the drag began, so the edge stays under the pointer at the spot where it was grabbed. */
  const onDown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    startX = e.clientX;
    startWidth = width.value;
    dragging.value = true;
    document.body.classList.add('dk-resizing');
  };

  /** Widens the panel by the distance the pointer moved left of where the drag began. */
  const onMove = (e) => {
    if (dragging.value) setWidth(startWidth - (e.clientX - startX));
  };

  /** Ends the drag and saves the width it reached. */
  const onUp = () => {
    if (!dragging.value) return;
    dragging.value = false;
    document.body.classList.remove('dk-resizing');
    setWidth(width.value, true);
  };

  /** Steps the width by 24 pixels, or 96 with Shift, and jumps to an end with Home or End. */
  const onResizeKey = (e) => {
    const step = e.shiftKey ? 96 : 24;
    if (e.key === 'ArrowLeft') setWidth(width.value + step, true);
    else if (e.key === 'ArrowRight') setWidth(width.value - step, true);
    else if (e.key === 'Home') setWidth(min, true);
    else if (e.key === 'End') setWidth(max.value, true);
    else return;
    e.preventDefault();
  };

  /** Keeps the maximum in step with the window. */
  const onWindowResize = () => {
    viewport.value = window.innerWidth;
  };

  window.addEventListener('resize', onWindowResize);
  onScopeDispose(() => {
    window.removeEventListener('resize', onWindowResize);
    document.body.classList.remove('dk-resizing');
  });

  return { width, wanted, max, min, initial, dragging, onDown, onMove, onUp, onResizeKey, setWidth };
};
