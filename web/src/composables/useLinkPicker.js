import { computed, nextTick, ref, toValue, watch } from 'vue';
import { useListNavigation } from '@/composables/useListNavigation.js';
import { useTicketSearch } from '@/composables/useTicketSearch.js';

const KINDS = [
  { key: 'blocks', label: 'Blocks' },
  { key: 'relates', label: 'Relates to' },
  { key: 'duplicates', label: 'Duplicates' },
];

/**
 * Provides the Add link form of a ticket's drawer: the kind of link, a search for the other ticket, and the choice that
 * writes the link.
 *
 * @param {import('vue').MaybeRefOrGetter<string>} code - The open ticket's code, or a function that returns it.
 * @param {ReturnType<typeof import('@/composables/useTicketWrites.js').useTicketWrites>} writes - The ticket store.
 * @param {() => import('@/api/tickets.js').Link[]} links - Returns the open ticket's links.
 * @returns {{
 *   kinds: import('vue').ComputedRef<Array<{ key: string, label: string, checked: boolean }>>,
 *   setKind: (key: string) => void,
 *   kindLabel: import('vue').ComputedRef<string>,
 *   term: import('vue').Ref<string>,
 *   items: import('vue').ComputedRef<import('@/api/tickets.js').Ticket[]>,
 *   isOpen: import('vue').Ref<boolean>,
 *   begin: () => void,
 *   toggle: () => void,
 *   choose: (target: string) => Promise<void>,
 *   cancel: () => void,
 *   selected: import('vue').Ref<number>,
 *   select: (i: number) => void,
 *   move: (by: number) => void,
 *   runAt: (i: number) => void,
 *   runSelected: () => void,
 *   onKeydown: (e: globalThis.KeyboardEvent) => void,
 * }} The kinds of link, each with its key, its label and whether it is the chosen one, the function that chooses a
 *   kind, the label of the chosen kind, the search text, the tickets found (those the open ticket does not already link
 *   to with the chosen kind), whether the form is open, the function that opens it afresh, the function that opens it
 *   or closes it when it is open, the function that writes the link to a ticket's code and closes the form once it is
 *   saved, the function that closes it, and the list navigation over the tickets found: the highlighted index, the
 *   functions that highlight an index, move the highlight, run an index and run the highlighted one, and the keydown
 *   handler.
 */
export const useLinkPicker = (code, writes, links) => {
  const isOpen = ref(false);
  const kind = ref('blocks');
  const text = ref('');
  const term = computed(() => text.value.trim());
  const { ticketItems: found } = useTicketSearch(term, ref(false));
  // Tickets the open ticket already links to with the chosen kind are left out.
  const linked = computed(
    () =>
      new Set(
        links()
          .filter((l) => l.kind === kind.value)
          .map((l) => l.code),
      ),
  );
  const items = computed(() => found.value.filter((t) => t.code !== toValue(code) && !linked.value.has(t.code)));
  const kinds = computed(() => KINDS.map((k) => ({ ...k, checked: k.key === kind.value })));
  const kindLabel = computed(() => KINDS.find((k) => k.key === kind.value).label);

  const focusAdd = () => nextTick(() => document.getElementById('add-link')?.focus());

  const setKind = (key) => {
    kind.value = key;
  };

  const begin = () => {
    kind.value = 'blocks';
    text.value = '';
    isOpen.value = true;
  };

  const cancel = () => {
    isOpen.value = false;
    focusAdd();
  };

  // The heading's Add button opens the form, and closes it when it is already open, so a second click keeps
  // nothing half typed from being wiped by a fresh start.
  const toggle = () => {
    if (isOpen.value) cancel();
    else begin();
  };

  const choose = async (target) => {
    const ok = await writes.link(toValue(code), kind.value, target);
    if (!ok) return;
    isOpen.value = false;
    focusAdd();
  };

  const nav = useListNavigation(items, (t) => choose(t.code), 'link-option-', [text, kind]);

  // Another ticket in the drawer starts without a form.
  watch(
    () => toValue(code),
    () => {
      isOpen.value = false;
    },
  );

  return { kinds, setKind, kindLabel, term: text, items, isOpen, begin, toggle, choose, cancel, ...nav };
};
