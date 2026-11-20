import { onScopeDispose } from 'vue';

// How long a touch must stay still to count as a long press, in milliseconds.
const LONG_PRESS_DELAY = 500;
// How far a touch may move and still count as still, in pixels.
const LONG_PRESS_SLOP = 10;
// How long after a fired press's own pointer lifts a click is still swallowed, in milliseconds. The click follows the
// touch end by a few milliseconds.
const SWALLOW_WINDOW = 400;

/**
 * Turns a still touch held for half a second into a call, ends that touch for the page so a drag library that waits
 * for the touch's next move never starts a drag from it, and swallows the click and native context menu that follow.
 * A click that never comes is forgiven 400 ms after the press's own pointer lifts, so a later keyboard Enter on the
 * element is never swallowed. The press's own real `touchend` is default-prevented, which keeps the browser from sending
 * the mouse events and the click it would send for that touch, so an outside-press listener on `mousedown` does not close
 * the menu the press opened.
 *
 * @param {(point: { x: number, y: number }) => void} onPress - Called with the point the touch started at.
 * @returns {{
 *   onPointerdown: (e: PointerEvent) => void,
 *   onPointermove: (e: PointerEvent) => void,
 *   onPointerup: (e: PointerEvent) => void,
 *   onPointercancel: (e: PointerEvent) => void,
 *   onClickCapture: (e: Event) => void,
 *   onContextmenuCapture: (e: Event) => void,
 *   onTouchend: (e: TouchEvent) => void,
 * }} The handlers to bind on the pressed element.
 */
export const useLongPress = (onPress) => {
  let timer = 0;
  let pointerId = null;
  let start = { x: 0, y: 0 };
  let firedId = null;
  let isSwallowing = false;
  let isAwaitingTouchend = false;
  let swallowTimer = 0;

  /** Cancels the pending press. */
  const clear = () => {
    clearTimeout(timer);
    timer = 0;
    pointerId = null;
  };

  /**
   * Ends the touch for the whole page with a synthetic `pointerup` and `touchend`: a still touch can have armed a drag
   * library that waits for the next move, so the fired press consumes the touch for every listener.
   */
  const endPress = (id) => {
    document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: id }));
    document.dispatchEvent(new Event('touchend', { bubbles: true }));
  };

  /** Runs the press: ends the touch, starts swallowing the click that follows, and calls the handler. */
  const fire = () => {
    const id = pointerId;
    clear();
    firedId = id;
    isSwallowing = true;
    isAwaitingTouchend = true;
    endPress(id);
    onPress(start);
  };

  const onPointerdown = (e) => {
    clearTimeout(swallowTimer);
    isSwallowing = false;
    isAwaitingTouchend = false;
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
    if (isSwallowing && e.pointerId === firedId) {
      clearTimeout(swallowTimer);
      swallowTimer = setTimeout(() => (isSwallowing = false), SWALLOW_WINDOW);
    }
  };

  /** Stops an event that follows a fired press from reaching the element, and says whether it did. */
  const swallowEvent = (e) => {
    if (!isSwallowing) return false;
    e.preventDefault();
    e.stopPropagation();
    return true;
  };

  const onClickCapture = (e) => {
    if (swallowEvent(e)) isSwallowing = false;
  };

  const onContextmenuCapture = swallowEvent;

  /** Cancels the real `touchend` of a fired press, so the browser sends no compatibility mouse events or click for it. */
  const onTouchend = (e) => {
    if (!isAwaitingTouchend) return;
    isAwaitingTouchend = false;
    e.preventDefault();
  };

  onScopeDispose(() => {
    clear();
    clearTimeout(swallowTimer);
    isSwallowing = false;
    isAwaitingTouchend = false;
  });

  return {
    onPointerdown,
    onPointermove,
    onPointerup,
    onPointercancel: onPointerup,
    onClickCapture,
    onContextmenuCapture,
    onTouchend,
  };
};
