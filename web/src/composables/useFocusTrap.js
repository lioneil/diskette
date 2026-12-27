import { onScopeDispose, toValue } from 'vue';

/**
 * Keeps Tab inside a container while it is active, for panels that are not native dialogs. Tab and Shift+Tab wrap at
 * the ends and pull stray focus back in.
 *
 * @param {import('vue').MaybeRefOrGetter} container - The root element, null when closed.
 * @param {import('vue').MaybeRefOrGetter<boolean>} active - Whether the trap intercepts Tab, which it does only while
 *   this is truthy.
 */
export const useFocusTrap = (container, active) => {
  const SEL = 'button, [href], input:not([type="hidden"]), select, textarea, summary, [tabindex]:not([tabindex="-1"])';

  const focusables = () => {
    const el = toValue(container);
    if (!el) return [];
    // Enabled, rendered and reachable by Tab, in document order. offsetParent is null for display: none, a control
    // inside an inert element, such as the ticket under a covering document, cannot take the focus, and Tab skips a
    // control with tabindex -1, such as a tab that is not the chosen one.
    return [...el.querySelectorAll(SEL)].filter(
      (n) => !n.disabled && n.offsetParent !== null && !n.closest('[inert]') && n.getAttribute('tabindex') !== '-1',
    );
  };

  const onKey = (e) => {
    if (e.key !== 'Tab' || !toValue(active)) return;
    // A menu or popover opened from inside the container is teleported out of it and handles Tab itself.
    if (document.activeElement?.closest('[data-popover="menu"], [data-popover="popover"]')) return;
    const items = focusables();
    if (!items.length) return;
    const at = document.activeElement;
    // A browser makes a wide code block a Tab stop with no tabindex, so it counts as inside though SEL misses it.
    const isInside = toValue(container).contains(at) && (at.matches(SEL) || !at.hasAttribute('tabindex'));
    const hasItem = (where) => items.some((n) => at.compareDocumentPosition(n) & where);
    if (e.shiftKey && !(isInside && hasItem(Node.DOCUMENT_POSITION_PRECEDING))) {
      e.preventDefault();
      items.at(-1).focus();
    } else if (!e.shiftKey && !(isInside && hasItem(Node.DOCUMENT_POSITION_FOLLOWING))) {
      e.preventDefault();
      items[0].focus();
    }
  };

  // Capture phase, so the trap runs first wherever focus sits.
  document.addEventListener('keydown', onKey, true);
  onScopeDispose(() => document.removeEventListener('keydown', onKey, true));
};
