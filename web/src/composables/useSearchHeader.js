import { nextTick, onScopeDispose, ref, watch } from 'vue';
import { useMediaQuery } from '@/composables/useMediaQuery.js';

/**
 * Reads the easing the header's motion uses from the page's tokens.
 *
 * @returns {string} The `--ease-out` curve, or `ease-out` when the token is missing.
 */
const easing = () => getComputedStyle(document.documentElement).getPropertyValue('--ease-out').trim() || 'ease-out';

/**
 * Builds the keyframes that move the field's magnifier between the button's spot and its own.
 *
 * @param {DOMRect} from - Where the flight starts.
 * @param {Element} to - The field's magnifier.
 * @returns {globalThis.Keyframe[]} The keyframes, from the button's spot to the field's.
 */
const flight = (from, to) => {
  const b = to.getBoundingClientRect();
  return [{ transform: `translate(${from.left - b.left}px, ${from.top - b.top}px)` }, { transform: 'none' }];
};

/**
 * The state of a search header: whether it shows its field, the focus moves, and the magnifier's flight between the
 * header's button and the field. Each header has its own; the flight is skipped under reduced motion or where the
 * Web Animations API is missing.
 *
 * @param {import('vue').Ref<string>} model - The query.
 * @param {import('vue').Ref<{ $el: HTMLElement } | null>} button - The template ref of the header's button.
 * @param {import('vue').Ref<{ focus: () => void, hasFocus: () => boolean, magnifier: () => Element | null } | null>} field - The header's field,
 *   which exists only while open.
 * @returns {{
 *   isOpen: import('vue').Ref<boolean>,
 *   isClosing: import('vue').Ref<boolean>,
 *   open: () => Promise<void>,
 *   close: (focusButton: boolean) => Promise<void>,
 * }} Whether the field shows, whether it is flying back to the button, and the actions that open and close it.
 */
export const useSearchHeader = (model, button, field) => {
  const isOpen = ref(model.value !== '');
  const isClosing = ref(false);
  const isMotionReduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  /** @type {Animation | null} */
  let closing = null;

  /**
   * Whether a flight can run on an element.
   *
   * @param {Element | null | undefined} el - The magnifier.
   * @returns {boolean} True when motion is allowed and the element can animate.
   */
  const canFly = (el) => !isMotionReduced.value && typeof el?.animate === 'function';

  /**
   * Finds where the button's icon is on the page.
   *
   * @returns {DOMRect | undefined} The icon's rect, or undefined with no button.
   */
  const buttonSpot = () => button.value?.$el.querySelector('svg')?.getBoundingClientRect();

  /** Stops a running closing flight and leaves the closing state. */
  const stopClosing = () => {
    closing?.cancel();
    closing = null;
    isClosing.value = false;
  };

  /** Opens the field and puts the focus in it, flying the magnifier over; an open header only takes the focus. */
  const open = async () => {
    stopClosing();
    if (isOpen.value) {
      field.value?.focus();
      return;
    }
    const start = buttonSpot();
    isOpen.value = true;
    await nextTick();
    field.value?.focus();
    const target = field.value?.magnifier();
    if (start && target && canFly(target)) {
      target.animate(flight(start, target), { duration: 280, easing: easing() });
    }
  };

  /**
   * Empties the query and shows the closed face, with the focus on the button when asked.
   *
   * @param {boolean} focusButton - Whether the button takes the focus.
   */
  const finish = async (focusButton) => {
    stopClosing();
    model.value = '';
    isOpen.value = false;
    await nextTick();
    if (focusButton) button.value?.$el.focus();
  };

  /**
   * Closes the header, flying the magnifier back to the button first. The closed face returns to the flow while it
   * flies, so the button's spot is measured once that has rendered.
   *
   * @param {boolean} focusButton - Whether the button takes the focus once closed.
   */
  const close = async (focusButton) => {
    if (!isOpen.value || isClosing.value) return;
    const target = field.value?.magnifier();
    if (!target || !canFly(target)) {
      await finish(focusButton);
      return;
    }
    isClosing.value = true;
    await nextTick();
    const start = buttonSpot();
    if (!isClosing.value || !field.value) return;
    if (!start) {
      await finish(focusButton);
      return;
    }
    closing = target.animate(flight(start, target).reverse(), { duration: 240, easing: easing(), fill: 'forwards' });
    const animation = closing;
    try {
      await animation.finished;
    } catch {
      return;
    }
    if (closing === animation) await finish(focusButton);
  };

  // A query emptied from outside, as the Epics sheet's closing empties the side card's, leaves an empty field nobody is
  // typing in, so the header closes. Escape, the clear button and typing keep the focus in the field and are left alone.
  watch(model, (now) => {
    if (now === '' && isOpen.value && !isClosing.value && !field.value?.hasFocus()) close(false);
  });

  onScopeDispose(() => closing?.cancel());

  return { isOpen, isClosing, open, close };
};
