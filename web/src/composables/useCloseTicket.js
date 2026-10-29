import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';

// The route names the open ticket; closing it returns to the board. The recently opened list is
// kept by the page through useOpenTicket, so this adds no second watcher.
export function useCloseTicket() {
  const route = useRoute();
  const router = useRouter();
  const code = computed(() => route.params.code || '');
  const close = () => router.push('/board');
  return { code, close };
}
