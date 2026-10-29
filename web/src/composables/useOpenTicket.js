import { computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useRecent } from '@/composables/useRecent.js';

// The route names the open ticket; opening one adds it to the recently opened list.
export function useOpenTicket() {
  const route = useRoute();
  const router = useRouter();
  const { remember } = useRecent();
  const code = computed(() => route.params.code || '');
  watch(
    code,
    (c) => {
      if (c) remember(c);
    },
    { immediate: true },
  );
  const close = () => router.push('/board');
  return { code, close };
}
