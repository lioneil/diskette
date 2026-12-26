import { nextTick, toValue, watch } from 'vue';
import { useShortcutTable } from '@/composables/useShortcutTable.js';

/**
 * Returns the focus to the editor that had it when the server was lost, once it is back. The drawer's body is hidden
 * meanwhile, which drops the focus to the page. It stays wherever the reader has put it since.
 *
 * @param {import('vue').MaybeRefOrGetter<boolean>} offline - Whether the server is away.
 * @param {import('vue').MaybeRefOrGetter<globalThis.HTMLElement | null>} body - The element that is hidden meanwhile.
 */
export const useOfflineFocus = (offline, body) => {
  const { isTyping } = useShortcutTable();
  /** @type {globalThis.HTMLElement | null} */
  let held = null;

  // Runs before the page is patched, while the focused element is still shown.
  watch(
    () => toValue(offline),
    async (isAway) => {
      if (isAway) {
        const active = /** @type {globalThis.HTMLElement} */ (document.activeElement);
        const isInEditor = isTyping(active) || active?.closest('.markdown-editor');
        held = isInEditor && toValue(body)?.contains(active) ? active : null;
        return;
      }
      await nextTick();
      if (held?.isConnected && document.activeElement === document.body) held.focus({ preventScroll: true });
      held = null;
    },
  );
};
