import { computed, nextTick, onMounted, onScopeDispose, watch } from 'vue';
import { useClipboard } from '@/composables/useClipboard.js';
import { useDocumentDrawer } from '@/composables/useDocumentDrawer.js';
import { useCommentWrites } from '@/composables/useCommentWrites.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useTicket } from '@/composables/useTicket.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';

// A spec is read before its plan, so those two lead; other documents keep the server's file name order.
const RANK = { spec: 0, plan: 1 };

/**
 * Provides what the ticket panel does: loads the ticket asked for, follows changes to it on disk, focuses the close
 * button, and calls onClose on Escape. Closing is left to the board, which owns the route and the focus.
 *
 * @param {{ code: string }} props - The panel's props, of which it reads the code of the ticket asked for.
 * @param {() => void} onClose - Called when Escape closes the panel.
 * @param {object} elements - The panel's template refs.
 * @param {import('vue').Ref<{ $el: globalThis.HTMLElement } | null>} elements.closeBtn - The close button component.
 * @param {import('vue').Ref<globalThis.HTMLElement | null>} elements.bodyEl - The panel's scrolling body.
 * @returns {{
 *   offline: import('vue').ComputedRef<boolean>,
 *   ticket: import('vue').ComputedRef<import('@/api/tickets.js').Detail | null>,
 *   isNotFound: import('vue').Ref<boolean>,
 *   error: import('vue').Ref<import('@/api/client.js').ApiError | null>,
 *   root: import('vue').ComputedRef<string>,
 *   docs: import('vue').ComputedRef<import('@/api/tickets.js').DocFile[]>,
 *   spec: import('vue').ComputedRef<import('@/api/tickets.js').DocFile | null>,
 *   documents: ReturnType<typeof import('@/composables/useDocumentDrawer.js').useDocumentDrawer>,
 *   writes: ReturnType<typeof import('@/composables/useTicketWrites.js').useTicketWrites>,
 *   commentWrites: ReturnType<typeof import('@/composables/useCommentWrites.js').useCommentWrites>,
 *   copyCode: () => Promise<boolean>,
 *   copyLink: () => Promise<boolean>,
 *   copyPath: () => Promise<boolean>,
 * }} Whether the event stream is down, the ticket on screen (null until the one asked for arrives), whether the server
 *   has no such ticket, the error a load ended with, the tickets root (the ticket file's path without its column
 *   folder, ticket folder and file name), the ticket's documents with a spec and a plan first, the spec, the document
 *   drawer, the ticket store, and the functions that copy the ticket's code, its link and its file path.
 */
export const useTicketPanel = (props, onClose, { closeBtn, bodyEl }) => {
  const { ticket, isNotFound, error, load } = useTicket();
  const writes = useTicketWrites(ticket);
  const commentWrites = useCommentWrites(ticket);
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
  onScopeDispose(() => {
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
    commentWrites,
    copyCode,
    copyLink,
    copyPath,
  };
};
