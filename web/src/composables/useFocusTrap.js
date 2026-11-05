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
    // Enabled, rendered and reachable, in document order. offsetParent is null for display: none, and a control
    // inside an inert element, such as the ticket under a covering document, cannot take the focus.
    return [...el.querySelectorAll(SEL)].filter((n) => !n.disabled && n.offsetParent !== null && !n.closest('[inert]'));
  };

  const onKey = (e) => {
    if (e.key !== 'Tab' || !toValue(active)) return;
    // A menu or popover opened from inside the container is teleported out of it and handles Tab itself.
    if (document.activeElement?.closest('[data-popover="menu"], [data-popover="popover"]')) return;
    const items = focusables();
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const at = document.activeElement;
    const inside = items.includes(at);
    if (e.shiftKey && (at === first || !inside)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (at === last || !inside)) {
      e.preventDefault();
      first.focus();
    }
  };

  // Capture phase, so the trap runs first wherever focus sits.
  document.addEventListener('keydown', onKey, true);
  onScopeDispose(() => document.removeEventListener('keydown', onKey, true));
};
