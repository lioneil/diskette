import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';

// The route names the open ticket; opening another replaces it and closing it returns to the board. This is
// the one place that reads the code from the route.
export function useTicketRoute() {
  const route = useRoute();
  const router = useRouter();
  const code = computed(() => route.params.code || '');
  const isOpen = computed(() => code.value !== '');
  const open = (c) => router.push(`/board/${encodeURIComponent(c)}`);
  const close = () => router.push('/board');
  return { code, isOpen, open, close };
}
