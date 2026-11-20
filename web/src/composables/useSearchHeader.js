import { nextTick, onScopeDispose, ref } from 'vue';
import { useMediaQuery } from '@/composables/useMediaQuery.js';

/**
 * The state of a search header: whether it shows its field, the focus moves, and the magnifier's flight between the
 * header's button and the field. Each header has its own; the flight is skipped under reduced motion or where the
 * Web Animations API is missing.
 *
 * @param {import('vue').Ref<string>} model - The query.
 * @param {import('vue').Ref<{ $el: HTMLElement } | null>} button - The template ref of the header's button.
 * @param {import('vue').Ref<{ focus: () => void, magnifier: () => Element | null } | null>} field - The header's field,
 *   which exists only while open.
 * @returns {{
 *   isOpen: import('vue').Ref<boolean>,
 *   open: () => Promise<void>,
 *   close: (focusButton: boolean) => void,
 * }} Whether the field shows, and the actions that open and close it.
 */
export const useSearchHeader = (model, button, field) => {
  const isOpen = ref(model.value !== '');
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  /** @type {Animation | null} */
  let closing = null;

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
   * Whether a flight can run on an element.
   *
   * @param {Element | null | undefined} el - The magnifier.
   * @returns {boolean} True when motion is allowed and the element can animate.
   */
  const canFly = (el) => !reduced.value && typeof el?.animate === 'function';

  /** Opens the field and puts the focus in it, flying the magnifier over; an open header only takes the focus. */
  const open = async () => {
    if (closing) {
      closing.cancel();
      closing = null;
    }
    if (isOpen.value) {
      field.value?.focus();
      return;
    }
    const start = button.value?.$el.querySelector('svg')?.getBoundingClientRect();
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
    closing?.cancel();
    closing = null;
    model.value = '';
    isOpen.value = false;
    await nextTick();
    if (focusButton) button.value?.$el.focus();
  };

  /**
   * Closes the header, flying the magnifier back to the button first.
   *
   * @param {boolean} focusButton - Whether the button takes the focus once closed.
   */
  const close = (focusButton) => {
    if (!isOpen.value || closing) return;
    const start = button.value?.$el.querySelector('svg')?.getBoundingClientRect();
    const target = field.value?.magnifier();
    if (!start || !target || !canFly(target)) {
      finish(focusButton);
      return;
    }
    closing = target.animate(flight(start, target).reverse(), { duration: 240, easing: easing(), fill: 'forwards' });
    closing.finished.then(
      () => finish(focusButton),
      () => {},
    );
  };

  onScopeDispose(() => closing?.cancel());

  return { isOpen, open, close };
};
