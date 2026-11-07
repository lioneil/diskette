import { nextTick, toValue, watch } from 'vue';

/**
 * Moves focus to the document's heading when the document drawer starts covering the ticket. The ticket's view goes
 * inert then, and if focus was inside it the browser drops focus to the page body.
 *
 * @param {import('vue').MaybeRefOrGetter<boolean>} covering - Whether a document covers the ticket.
 * @param {import('vue').MaybeRefOrGetter} root - The element around the ticket and the document.
 */
export const useCoverFocus = (covering, root) => {
  watch(
    () => toValue(covering),
    async (now) => {
      if (!now) return;
      const el = toValue(root);
      const view = el?.querySelector('[data-ticket-view]');
      const active = document.activeElement;
      if (!view || !active || !view.contains(active)) return;
      await nextTick();
      el.querySelector('h2.document-drawer-title')?.focus();
    },
    { flush: 'sync' },
  );
};
