import { computed, nextTick, onBeforeUnmount, onMounted, watch } from 'vue';
import { useClipboard } from '@/composables/useClipboard.js';
import { useDocumentDrawer } from '@/composables/useDocumentDrawer.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useTicket } from '@/composables/useTicket.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';

// A spec is read before its plan, so those two lead; other documents keep the server's file name order.
const RANK = { spec: 0, plan: 1 };

// What the ticket panel does: loads the ticket asked for, follows changes to it on disk, focuses the
// close button, and calls onClose on Escape. Closing is left to the board, which owns the route and the focus.
export const useTicketPanel = (props, onClose, { closeBtn, bodyEl }) => {
  const { ticket, isNotFound, error, load } = useTicket();
  const writes = useTicketWrites(ticket);
  const { copy, copyPath: copyFilePath, copyTicketLink } = useClipboard();

  const copyLink = () => copyTicketLink(props.code);
  /** Copies the ticket's code, the handle it goes by in branches, commits and the CLI. */
  const copyCode = () => copy(props.code, `Copied ${props.code}`);

  // The ticket on screen is the one asked for; until it arrives the panel shows a skeleton.
  const shown = computed(() => (ticket.value?.code === props.code ? ticket.value : null));
  const copyPath = () => copyFilePath(shown.value.path);
  // Documents and comments resolve their links against the tickets root, which is the ticket file's
  // path without its column folder, ticket folder and file name.
  const root = computed(() => (shown.value ? shown.value.path.split('/').slice(0, -3).join('/') : ''));
  const docs = computed(() => [...(shown.value?.docs || [])].sort((a, b) => (RANK[a.kind] ?? 2) - (RANK[b.kind] ?? 2)));
  const spec = computed(() => docs.value.find((d) => d.kind === 'spec') ?? null);
  // The document read beside the ticket, named in the address.
  const documents = useDocumentDrawer({ ticket: shown, docs });

  watch(
    () => props.code,
    (code) => {
      if (bodyEl.value) bodyEl.value.scrollTop = 0;
      load(code);
      // Following a ticket link inside the drawer removes the clicked link, which drops focus to the body.
      if (closeBtn.value) nextTick(() => closeBtn.value?.$el.focus({ preventScroll: true }));
    },
    { immediate: true },
  );

  // A change to this ticket on disk fetches it again; the panel keeps its scroll position because the
  // ticket on screen is replaced in place.
  const { refreshed, isConnected } = useLiveUpdates();
  const offline = computed(() => !isConnected.value);
  watch(refreshed, () => load(props.code));

  // Escape closes the open document first, with the focus back on its row, then the ticket.
  const onEscape = (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    e.preventDefault();
    if (documents.doc.value) documents.close({ returnFocus: true });
    else onClose();
  };

  onMounted(() => {
    document.addEventListener('keydown', onEscape);
    nextTick(() => closeBtn.value?.$el.focus({ preventScroll: true }));
  });
  onBeforeUnmount(() => {
    document.removeEventListener('keydown', onEscape);
  });

  return {
    offline,
    ticket: shown,
    isNotFound,
    error,
    root,
    docs,
    spec,
    documents,
    writes,
    copyCode,
    copyLink,
    copyPath,
  };
};
