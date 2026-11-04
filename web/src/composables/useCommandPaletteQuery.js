import { computed } from 'vue';
import { useCommandPalette } from '@/composables/useCommandPalette.js';

/**
 * Provides what the palette's query asks for: a leading > switches to commands, and the term is the rest, trimmed.
 *
 * @returns {{
 *   query: import('vue').Ref<string>,
 *   commandMode: import('vue').ComputedRef<boolean>,
 *   term: import('vue').ComputedRef<string>,
 *   choose: (item: { code?: string, run?: () => void }) => void,
 * }} The query, whether it asks for commands, the term, and the function that acts on the entry picked: a command
 *   runs, a ticket opens.
 */
export const useCommandPaletteQuery = () => {
  const { query, openTicket } = useCommandPalette();

  const commandMode = computed(() => query.value.startsWith('>'));
  const term = computed(() => (commandMode.value ? query.value.slice(1) : query.value).trim());

  const choose = (item) => {
    if (commandMode.value) item.run();
    else openTicket(item.code);
  };

  return { query, commandMode, term, choose };
};
