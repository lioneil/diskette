import { onMounted } from 'vue';
import { useDocumentTitle } from '@/composables/useDocumentTitle.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useMeta } from '@/composables/useMeta.js';
import { useShortcuts } from '@/composables/useShortcuts.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

/**
 * Does what the app does once at start: loads the project, follows its changes, binds the keys and titles the page.
 */
export const useBootstrap = () => {
  const { code } = useTicketRoute();
  const { loadMeta } = useMeta();
  const { start } = useLiveUpdates();
  useDocumentTitle();
  useShortcuts();
  onMounted(() => {
    loadMeta().catch(() => {});
    start(() => code.value);
  });
};
