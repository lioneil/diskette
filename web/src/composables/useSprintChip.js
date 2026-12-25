import { computed, nextTick, onBeforeUnmount, onScopeDispose, ref, toValue, watch } from 'vue';
import { useFocusTrap } from '@/composables/useFocusTrap.js';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useMeta } from '@/composables/useMeta.js';
import { useSprintDays } from '@/composables/useSprintDays.js';
import { useSprints } from '@/composables/useSprints.js';

// Space between the chip and the popover, the popover's least distance from the window's edges, and the arrow's
// least distance from the popover's ends.
const GAP = 10;
const EDGE = 8;
const ARROW = 18;

/**
 * Keeps a number between two bounds.
 *
 * @param {number} min - The lower bound.
 * @param {number} value - The number.
 * @param {number} max - The upper bound, which wins over min when they cross.
 * @returns {number} The bounded number.
 */
const clamp = (min, value, max) => {
  return Math.max(min, Math.min(value, max));
};

/**
 * A button for the active sprint, in the app bar or the Board header, and the details it opens: a popover placed on the
 * button, or a bottom sheet on a phone. The days count from the server's today. Escape, a mousedown outside, the scrim,
 * focus leaving the popover and a window resize close it. When the button leaves the page with focus on it, as when the
 * details open Planning from the Board, focus moves to the app bar's button.
 *
 * @param {import('vue').MaybeRefOrGetter<HTMLElement | { $el: HTMLElement } | null>} chip - The chip, or its component.
 * @param {import('vue').Ref<HTMLElement | null>} panel - The popover or the sheet while it is open.
 * @returns {{
 *   active: import('vue').ComputedRef<object | null>,
 *   days: import('vue').ComputedRef<{ text: string, short: string, late: boolean, pace: number | null } | null>,
 *   label: import('vue').ComputedRef<string>,
 *   isOpen: import('vue').Ref<boolean>,
 *   isPhone: import('vue').Ref<boolean>,
 *   pos: import('vue').Ref<{ top: number, left: number, arrow: number, above: boolean }>,
 *   toggle: () => void,
 *   close: (restore?: boolean) => void,
 *   leave: (e: FocusEvent) => void,
 *   keydown: (e: KeyboardEvent) => void,
 * }} The chip's state and handlers.
 */
export const useSprintChip = (chip, panel) => {
  const { active, loadSprints } = useSprints();
  const { sprintDays } = useSprintDays();
  const { today, loadMeta } = useMeta();
  const isPhone = useMediaQuery('(max-width: 760px)');

  /** @type {import('vue').Ref<boolean>} */
  const isOpen = ref(false);
  /** @type {import('vue').Ref<{ top: number, left: number, arrow: number, above: boolean }>} */
  const pos = ref({ top: 0, left: 0, arrow: 0, above: false });

  /** @type {import('vue').ComputedRef<{ text: string, short: string, late: boolean, pace: number | null } | null>} */
  const days = computed(() => (active.value ? sprintDays(active.value, today.value) : null));

  /** @type {import('vue').ComputedRef<string>} */
  const label = computed(() => {
    if (!active.value) return '';
    const { code, name, done_points: done, scope_points: scope } = active.value;
    const text = days.value.text ? `, ${days.value.text.toLowerCase()}` : '';
    return `${code} ${name}, ${done} of ${scope} points${text}`;
  });

  /**
   * The chip's element, from the element itself or from the component that renders it.
   *
   * @returns {HTMLElement | null} The chip.
   */
  const chipElement = () => {
    const value = /** @type {(HTMLElement & { $el?: HTMLElement }) | null} */ (toValue(chip));
    return value?.$el ?? value ?? null;
  };

  /**
   * Puts the popover under the chip and centered on it, slid to stay inside the window with its arrow on the chip, or
   * above the chip when the room below is too short and the room above is larger.
   *
   * @returns {void}
   */
  const place = () => {
    const box = panel.value;
    const anchor = chipElement();
    if (!box || !anchor) return;
    const rect = anchor.getBoundingClientRect();
    const width = box.offsetWidth;
    const height = box.offsetHeight;
    const center = rect.left + rect.width / 2;
    const left = clamp(EDGE, center - width / 2, window.innerWidth - width - EDGE);
    const below = window.innerHeight - rect.bottom - EDGE;
    const above = rect.top - EDGE;
    const up = height + GAP > below && above > below;
    pos.value = {
      top: up ? rect.top - height - GAP : rect.bottom + GAP,
      left,
      arrow: clamp(ARROW, center - left, width - ARROW),
      above: up,
    };
  };

  /**
   * Closes the details.
   *
   * @param {boolean} [restore] - Whether focus goes back to the chip; false when omitted.
   * @returns {void}
   */
  const close = (restore = false) => {
    if (!isOpen.value) return;
    isOpen.value = false;
    unlisten();
    if (restore) chipElement()?.focus();
  };

  /**
   * Closes the popover on a mousedown outside it and the chip. On a phone the scrim takes that mousedown and closes
   * the sheet itself.
   *
   * @param {MouseEvent} e - The mousedown.
   * @returns {void}
   */
  const outside = (e) => {
    const target = /** @type {Node} */ (e.target);
    if (isPhone.value || panel.value?.contains(target) || chipElement()?.contains(target)) return;
    close();
  };

  /**
   * Closes the details on Escape wherever the focus is. The window's capture phase runs before every other Escape
   * handler, so a drawer or dialog behind the details stays open.
   *
   * @param {KeyboardEvent} e - The key press.
   * @returns {void}
   */
  const escape = (e) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    close(true);
  };

  /**
   * The popover is placed once on the chip, so a resize would strand it. The phone sheet is anchored to the window and
   * stays open.
   *
   * @returns {void}
   */
  const dismiss = () => {
    if (!isPhone.value) close(true);
  };

  /**
   * Removes the listeners that close the details.
   *
   * @returns {void}
   */
  const unlisten = () => {
    document.removeEventListener('mousedown', outside);
    window.removeEventListener('keydown', escape, true);
    window.removeEventListener('resize', dismiss);
  };

  /**
   * Reads the meta again so a board left open overnight counts from the server's new day. The details open at once, and
   * their days count from the new day once the meta answers. A failed read keeps the last meta.
   *
   * @returns {void}
   */
  const refreshToday = () => {
    loadMeta(true).catch(() => {});
  };

  /**
   * Opens the details, places the popover and focuses the details' button.
   *
   * @returns {Promise<void>} Resolves once the details are drawn and focused.
   */
  const show = async () => {
    refreshToday();
    isOpen.value = true;
    document.addEventListener('mousedown', outside);
    window.addEventListener('keydown', escape, true);
    window.addEventListener('resize', dismiss);
    await nextTick();
    if (!isPhone.value) place();
    panel.value?.querySelector('button')?.focus();
  };

  /**
   * Opens the details, or closes them with focus on the chip.
   *
   * @returns {void}
   */
  const toggle = () => {
    if (isOpen.value) close(true);
    else show();
  };

  /**
   * Closes the popover when focus moves to something outside it and the chip.
   *
   * @param {FocusEvent} e - The focusout from the popover.
   * @returns {void}
   */
  const leave = (e) => {
    const to = /** @type {Node | null} */ (e.relatedTarget);
    if (isPhone.value || !to || panel.value?.contains(to) || chipElement()?.contains(to)) return;
    close();
  };

  /**
   * Closes the popover on Tab with focus on the chip, and the browser's own Tab then moves on from the chip, since
   * the popover is at the end of the page and the next stop after it would be outside the document.
   *
   * @param {KeyboardEvent} e - The key press in the popover.
   * @returns {void}
   */
  const keydown = (e) => {
    if (e.key === 'Tab' && !isPhone.value) close(true);
  };

  useFocusTrap(panel, () => isOpen.value && isPhone.value);
  watch(active, async (sprint) => {
    if (!sprint) {
      close();
      return;
    }
    if (isOpen.value && !isPhone.value) {
      await nextTick();
      place();
    }
  });
  // A sheet that widens past the phone's width would become a popover with no place.
  watch(isPhone, () => close(true));
  onBeforeUnmount(() => {
    if (chipElement() !== document.activeElement) return;
    /** @type {HTMLElement | null} */ (document.querySelector('[data-sprint-button]'))?.focus();
  });
  onScopeDispose(unlisten);
  loadSprints();

  return { active, days, label, isOpen, isPhone, pos, toggle, close, leave, keydown };
};
