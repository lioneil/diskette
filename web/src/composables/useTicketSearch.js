import { computed, ref, watch } from 'vue';
import { listTickets } from '@/api/tickets.js';
import { useBoard } from '@/composables/useBoard.js';
import { useCommands } from '@/composables/useCommands.js';
import { useDebounce } from '@/composables/useDebounce.js';
import { useRecent } from '@/composables/useRecent.js';

/**
 * Provides what the command palette lists. Empty, it lists the tickets opened lately; text searches tickets; in command
 * mode it lists the commands.
 *
 * @param {import('vue').Ref<string>} term - The trimmed search text.
 * @param {import('vue').Ref<boolean>} commandMode - Whether the palette lists commands.
 * @returns {{
 *   items: import('vue').ComputedRef<Array<import('@/api/tickets.js').Ticket | { label: string, icon: import('vue').Component, kbd?: string[], run: () => void }>>,
 *   ticketItems: import('vue').ComputedRef<import('@/api/tickets.js').Ticket[]>,
 *   commandItems: import('vue').ComputedRef<{ label: string, icon: import('vue').Component, kbd?: string[], run: () => void }[]>,
 *   group: import('vue').ComputedRef<string>,
 *   searched: import('vue').ComputedRef<boolean>,
 *   parts: (text: string, q: string) => Array<{ text: string, mark?: boolean }>,
 * }} The entries to list, the tickets alone, the commands alone, the heading of the group they are in, whether the server's answer for the current text has
 *   arrived, and the function that splits text around each occurrence of the search text q, so the matches can be
 *   marked.
 */
export const useTicketSearch = (term, commandMode) => {
  const { commands } = useCommands();
  const { tickets } = useBoard();
  const { recent } = useRecent();

  /** @type {import('vue').Ref<import('@/api/tickets.js').Ticket[]>} */
  const found = ref([]);
  /** @type {import('vue').Ref<string | null>} */
  const foundFor = ref(null);
  /** @type {import('vue').Ref<string | null>} */
  const settled = ref(null);
  let turn = 0;

  const commandItems = computed(() => {
    const t = term.value.toLowerCase();
    return commands.value.filter((c) => c.label.toLowerCase().includes(t));
  });

  const ticketItems = computed(() => {
    if (term.value) {
      // The server's text search reads titles and bodies, so a code is matched here, on the board's tickets.
      const t = term.value.toLowerCase();
      const byCode = tickets.value.filter((x) => x.code.toLowerCase().includes(t));
      const codes = new Set(byCode.map((x) => x.code));
      // Results fetched for an earlier term are not shown while the next request is pending.
      const fetched = foundFor.value === term.value ? found.value : [];
      return [...byCode, ...fetched.filter((x) => !codes.has(x.code))].slice(0, 30);
    }
    return recent.value.map((code) => tickets.value.find((t) => t.code === code)).filter(Boolean);
  });

  const items = computed(() => (commandMode.value ? commandItems.value : ticketItems.value));

  const group = computed(() => (term.value ? 'Tickets' : 'Recently opened'));
  const searched = computed(() => !commandMode.value && term.value !== '' && settled.value === term.value);

  const search = async (text) => {
    const mine = ++turn;
    try {
      const result = await listTickets(text);
      if (mine !== turn || text !== term.value) return;
      found.value = result.slice(0, 30);
    } catch {
      if (mine !== turn || text !== term.value) return;
      found.value = [];
    }
    foundFor.value = text;
    settled.value = text;
  };
  const later = useDebounce(search, 150);

  watch(
    term,
    (t) => {
      if (!commandMode.value && t) later(t);
    },
    { immediate: true },
  );

  // Splits text around each occurrence of the search text, so the matches can be marked.
  const parts = (text, q) => {
    if (!q) return [{ text }];
    const low = text.toLowerCase();
    const find = q.toLowerCase();
    const out = [];
    let pos = 0;
    for (let at = low.indexOf(find); at >= 0; at = low.indexOf(find, pos)) {
      if (at > pos) out.push({ text: text.slice(pos, at) });
      out.push({ text: text.slice(at, at + find.length), mark: true });
      pos = at + find.length;
    }
    if (pos < text.length) out.push({ text: text.slice(pos) });
    return out;
  };

  return { items, ticketItems, commandItems, group, searched, parts };
};
