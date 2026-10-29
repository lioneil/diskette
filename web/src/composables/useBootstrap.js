import { onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useDocumentTitle } from '@/composables/useDocumentTitle.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useMeta } from '@/composables/useMeta.js';
import { useShortcuts } from '@/composables/useShortcuts.js';

// What the app does once at start: load the project, follow its changes, bind the keys, title the page.
export function useBootstrap() {
  const route = useRoute();
  const { loadMeta } = useMeta();
  const { start } = useLiveUpdates();
  useDocumentTitle();
  useShortcuts();
  onMounted(() => {
    loadMeta().catch(() => {});
    start(() => route.params.code || '');
  });
}
