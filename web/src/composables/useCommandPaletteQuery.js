import { computed } from 'vue';
import { useCommandPalette } from '@/composables/useCommandPalette.js';

// What the palette's query asks for: a leading > switches to commands, and term is the rest, trimmed.
// choose acts on the entry picked: a command runs, a ticket opens.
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
