import { onScopeDispose, toValue, watch } from 'vue';

// Whether a button is disabled, by the attribute or by `aria-disabled`.
const isDisabled = (button) => button.disabled || button.getAttribute('aria-disabled') === 'true';

/**
 * Provides the roving Tab stop of a toolbar and its Left, Right, Home and End keys. One enabled button holds
 * `tabindex="0"` and the others `-1`; the stop moves to the next enabled button when its own button is disabled.
 *
 * @param {import('vue').MaybeRefOrGetter<HTMLElement | undefined>} toolbar - The toolbar element.
 * @returns {{
 *   onKeydown: (e: globalThis.KeyboardEvent) => void,
 *   onFocusin: (e: globalThis.FocusEvent) => void,
 * }} The keydown handler for the arrow, Home and End keys, and the focusin handler that moves the Tab stop to the
 *   focused button.
 */
export const useToolbarNavigation = (toolbar) => {
  let stop = null;
  let observer = null;

  // The toolbar's buttons in document order.
  const buttons = () => [...(toValue(toolbar)?.querySelectorAll('button') ?? [])];

  // Gives the Tab stop to the focused button, or else keeps it, or moves it to the next enabled button when its own is
  // gone or disabled, and sets every button's `tabindex` to match.
  const sync = () => {
    const list = buttons();
    const focused = list.find((b) => b === document.activeElement);
    if (focused && !isDisabled(focused)) stop = focused;
    if (!stop || isDisabled(stop) || !list.includes(stop)) {
      const from = list.indexOf(stop);
      stop = null;
      for (let step = 1; step <= list.length; step += 1) {
        const candidate = list[(from + step + list.length) % list.length];
        if (!isDisabled(candidate)) {
          stop = candidate;
          break;
        }
      }
    }
    for (const button of list) button.setAttribute('tabindex', button === stop ? '0' : '-1');
  };

  watch(
    () => toValue(toolbar),
    (el) => {
      observer?.disconnect();
      observer = null;
      if (!el) return;
      sync();
      observer = new MutationObserver(sync);
      observer.observe(el, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['disabled', 'aria-disabled'],
      });
    },
    { flush: 'post', immediate: true },
  );

  onScopeDispose(() => observer?.disconnect());

  const onKeydown = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const steps = { ArrowLeft: -1, ArrowRight: 1 };
    if (!(e.key in steps) && e.key !== 'Home' && e.key !== 'End') return;
    const enabled = buttons().filter((b) => !isDisabled(b));
    const at = enabled.indexOf(e.target.closest('button'));
    if (at < 0) return;
    e.preventDefault();
    const ends = { Home: 0, End: enabled.length - 1 };
    const to = e.key in ends ? ends[e.key] : (at + steps[e.key] + enabled.length) % enabled.length;
    enabled[to].focus();
  };

  const onFocusin = (e) => {
    const button = e.target.closest?.('button');
    if (!button || isDisabled(button)) return;
    stop = button;
    sync();
  };

  return { onKeydown, onFocusin };
};
