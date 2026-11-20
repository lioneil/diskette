import { onScopeDispose } from 'vue';

const LONG_PRESS_DELAY = 500;
const LONG_PRESS_SLOP = 10;

/**
 * Turns a still touch held for half a second into a call, ends that touch for the page so the board's
 * drag library never starts a drag from it, and swallows the click and native context menu that follow.
 *
 * @param {(point: { x: number, y: number }) => void} onPress - Called with the point the touch started at.
 * @returns {{
 *   onPointerdown: (e: PointerEvent) => void,
 *   onPointermove: (e: PointerEvent) => void,
 *   onPointerup: (e: PointerEvent) => void,
 *   onPointercancel: (e: PointerEvent) => void,
 *   onClickCapture: (e: Event) => void,
 *   onContextmenuCapture: (e: Event) => void,
 * }} The handlers to bind on the pressed element.
 */
export const useLongPress = (onPress) => {
  let timer = 0;
  let pointerId = null;
  let start = { x: 0, y: 0 };
  let swallow = false;

  const clear = () => {
    clearTimeout(timer);
    timer = 0;
    pointerId = null;
  };

  const endPress = (id) => {
    document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: id }));
    document.dispatchEvent(new Event('touchend', { bubbles: true }));
  };

  const fire = () => {
    const id = pointerId;
    clear();
    swallow = true;
    endPress(id);
    onPress(start);
  };

  const onPointerdown = (e) => {
    swallow = false;
    if (e.pointerType !== 'touch') return;
    if (timer && e.pointerId !== pointerId) return clear();
    clear();
    pointerId = e.pointerId;
    start = { x: e.clientX, y: e.clientY };
    timer = setTimeout(fire, LONG_PRESS_DELAY);
  };

  const onPointermove = (e) => {
    if (!timer || e.pointerId !== pointerId) return;
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > LONG_PRESS_SLOP) clear();
  };

  const onPointerup = (e) => {
    if (e.pointerId === pointerId) clear();
  };

  const swallowEvent = (e) => {
    if (!swallow) return false;
    e.preventDefault();
    e.stopPropagation();
    return true;
  };

  const onClickCapture = (e) => {
    if (swallowEvent(e)) swallow = false;
  };

  const onContextmenuCapture = swallowEvent;

  onScopeDispose(clear);

  return {
    onPointerdown,
    onPointermove,
    onPointerup,
    onPointercancel: onPointerup,
    onClickCapture,
    onContextmenuCapture,
  };
};
