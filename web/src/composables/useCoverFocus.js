import { nextTick, toValue, watch } from 'vue';

// When the document drawer starts covering the ticket, the ticket's view goes inert. If focus was inside it, the
// browser drops focus to the page body, so move it to the document's heading instead.
export const useCoverFocus = (covering, root) => {
  watch(
    () => toValue(covering),
    async (now) => {
      if (!now) return;
      const el = toValue(root);
      const view = el?.querySelector('.dk-ticket-view');
      const active = document.activeElement;
      if (!view || !active || !view.contains(active)) return;
      await nextTick();
      el.querySelector('h2.dk-document-title')?.focus();
    },
    { flush: 'sync' },
  );
};
