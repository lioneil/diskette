import { watch } from 'vue';
import { useMeta } from '@/composables/useMeta.js';

export function useDocumentTitle() {
  const { meta } = useMeta();
  watch(
    meta,
    (m) => {
      if (m) document.title = `${m.name} board`;
    },
    { immediate: true },
  );
}
