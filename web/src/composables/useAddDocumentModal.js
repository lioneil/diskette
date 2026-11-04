import { computed, effectScope, nextTick, ref, watch } from 'vue';
import { useDocumentDrawer } from '@/composables/useDocumentDrawer.js';
import { useMeta } from '@/composables/useMeta.js';
import { useOverlay } from '@/composables/useOverlay.js';

// A spec is read before its plan, so those two lead the kinds offered.
const FIRST = ['spec', 'plan'];
const RESERVED = ['ticket', 'comment'];

// The Add document modal's state, shared by the button that opens it and the modal.
const ticket = ref(null);
const newKind = ref('');
const error = ref('');
const selected = ref(0);
let writes = null;

// The watchers are shared by every caller, so they run once, in a scope no component owns.
/** @type {import('vue').EffectScope | undefined} */
let scope;

/** Creates the watchers on the shared state, once, inside the detached scope. */
const wire = () => {
  watch(newKind, () => {
    error.value = '';
  });
};

/**
 * Provides the Add document modal's state, shared by the button that opens it and the modal.
 *
 * @returns {{
 *   isOpen: import('vue').ComputedRef<boolean>,
 *   code: import('vue').ComputedRef<string>,
 *   kinds: import('vue').ComputedRef<string[]>,
 *   newKind: import('vue').Ref<string>,
 *   error: import('vue').Ref<string>,
 *   selected: import('vue').Ref<number>,
 *   open: (ticket: import('@/api/tickets.js').Detail, writes: { addDoc: (code: string, kind: string) => Promise<import('@/api/tickets.js').DocFile | null> }) => void,
 *   pick: (kind: string) => Promise<void>,
 *   submit: () => void,
 *   close: () => void,
 *   select: (index: number) => void,
 *   onKeydown: (e: globalThis.KeyboardEvent) => void,
 * }} Whether the modal is open, the code of the ticket it adds to, the kinds still offered (a spec and a plan lead),
 *   the word typed for a new kind, the message about that word, the index of the highlighted kind, the function that
 *   opens the modal for a ticket with the writes that add a document, the function that adds a document of a kind, the
 *   function that adds the typed kind once it passes the checks, the function that closes the modal, the function that
 *   highlights a kind, and the keydown handler that moves through the kinds with the arrow keys and picks one with
 *   Enter.
 */
export const useAddDocumentModal = () => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }
  const overlay = useOverlay();
  const { meta } = useMeta();
  const { focusRow } = useDocumentDrawer();

  const isOpen = computed(() => overlay.active.value === 'add-document' && ticket.value !== null);
  const code = computed(() => ticket.value?.code ?? '');
  const kinds = computed(() => {
    const have = new Set((ticket.value?.docs ?? []).map((d) => d.kind));
    return [...new Set([...FIRST, ...(meta.value?.doc_kinds ?? [])])].filter((k) => !have.has(k));
  });

  const open = (t, w) => {
    ticket.value = t;
    writes = w;
    newKind.value = '';
    error.value = '';
    selected.value = 0;
    overlay.open('add-document');
  };

  const close = () => overlay.close();

  // The new document's row takes the focus, so it can be read or copied from there; the document does not open.
  const add = async (kind) => {
    const doc = await writes.addDoc(code.value, kind);
    if (!doc) return;
    const docKinds = meta.value?.doc_kinds ?? [];
    if (meta.value && !docKinds.includes(kind)) {
      meta.value = { ...meta.value, ['doc_kinds']: [...docKinds, kind] };
    }
    overlay.close({ restore: false });
    await nextTick();
    focusRow(doc.path);
  };

  const pick = (kind) => add(kind);

  const submit = () => {
    const kind = newKind.value.trim();
    if (RESERVED.includes(kind)) {
      error.value = 'ticket and comment are reserved, try another word';
      return;
    }
    if (!/^[a-z][a-z0-9]*$/.test(kind)) {
      error.value = 'Use one lowercase word, such as design';
      return;
    }
    add(kind);
  };

  const select = (i) => {
    selected.value = i;
  };

  // Arrow keys move through the kinds and Enter picks the highlighted one.
  const onKeydown = (e) => {
    const n = kinds.value.length;
    if (!n) return;
    const to = { ArrowDown: selected.value + 1, ArrowUp: selected.value - 1, Home: 0, End: n - 1 }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      selected.value = (to + n) % n;
    } else if (e.key === 'Enter') {
      e.preventDefault();
      pick(kinds.value[selected.value]);
    }
  };

  return { isOpen, code, kinds, newKind, error, selected, open, pick, submit, close, select, onKeydown };
};
