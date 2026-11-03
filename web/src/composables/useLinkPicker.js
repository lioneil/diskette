import { computed, nextTick, ref, toValue, watch } from 'vue';
import { useListNavigation } from '@/composables/useListNavigation.js';
import { useTicketSearch } from '@/composables/useTicketSearch.js';

const KINDS = [
  { key: 'blocks', label: 'Blocks' },
  { key: 'relates', label: 'Relates to' },
  { key: 'duplicates', label: 'Duplicates' },
];

// The Add link form of a ticket's drawer: the kind of link, a search for the other ticket, and the choice that
// writes the link. code is the open ticket's code, or a function returning it. links returns the open ticket's links.
export const useLinkPicker = (code, writes, links) => {
  const isOpen = ref(false);
  const kind = ref('blocks');
  const text = ref('');
  const term = computed(() => text.value.trim());
  const { items: found } = useTicketSearch(term, ref(false));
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
