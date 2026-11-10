import { nextTick, onScopeDispose, toValue } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useMeta } from '@/composables/useMeta.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useShortcutTable } from '@/composables/useShortcutTable.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

/**
 * The keys that work while the ticket drawer is open, looked up in the drawer group of the shared shortcut table. A
 * key runs only with no Ctrl, Cmd or Alt held, nothing being typed, and no dialog, palette, menu or popover open; a
 * row that needs write access does nothing on a board without it. The field, description and More actions keys first
 * close a document that covers the ticket, so they act on the ticket the reader can then see.
 *
 * @param {object} drawer - What the open ticket drawer offers.
 * @param {import('vue').MaybeRefOrGetter<object | null>} drawer.ticket - The ticket on screen, or null while it loads.
 * @param {import('vue').MaybeRefOrGetter<Array<{ kind: string, path: string }>>} drawer.docs - Its documents, in the
 *   order the Documents section lists them.
 * @param {{ toggle: (path: string, options?: { returnFocus?: boolean }) => Promise<void>, close: (options?: { returnFocus?: boolean }) => Promise<void> }} drawer.documents - The document drawer's state.
 * @param {import('vue').MaybeRefOrGetter<boolean>} drawer.cover - Whether an open document covers the ticket.
 * @param {import('vue').Ref<{ openField: (field: string) => void } | null>} drawer.fields - The ticket's fields.
 * @param {import('vue').Ref<{ edit: () => void } | null>} drawer.description - The ticket's description.
 * @param {import('vue').Ref<{ open: () => void } | null>} drawer.menu - The More actions menu.
 * @param {import('vue').Ref<{ open: () => void } | null>} drawer.status - The status menu in the header.
 * @param {import('vue').Ref<{ open: (crumb: string) => void } | null>} drawer.crumbs - The epic and sprint menus in the
 *   header.
 * @param {() => void} drawer.copyLink - Copies the ticket's link.
 * @param {() => void} drawer.copyPath - Copies the ticket's file path.
 */
export const useDrawerShortcuts = ({
  ticket,
  docs,
  documents,
  cover,
  fields,
  description,
  menu,
  status,
  crumbs,
  copyLink,
  copyPath,
}) => {
  const { tickets } = useBoard();
  const { viewColumns } = useBoardView();
  const { canWrite } = useMeta();
  const { isAnyOpen } = useOverlay();
  const { open: openTicket } = useTicketRoute();
  const { findRow, isTyping } = useShortcutTable();

  // The ticket before (by -1) or after (by 1) the open one in its column, in the order the board shows them, or in
  // the board's own order when a filter hides the open ticket. It stops at the ends of the column.
  const step = (by) => {
    const t = toValue(ticket);
    const shown = viewColumns.value.find((c) => c.name === t.column)?.tickets.map((x) => x.code) ?? [];
    const lane = shown.includes(t.code) ? shown : tickets.value.filter((x) => x.column === t.column).map((x) => x.code);
    const at = lane.indexOf(t.code);
    if (at < 0) return;
    const next = lane[at + by];
    if (next) openTicket(next);
  };

  // Reads a document, or closes it when it is the one open, with the focus back on its row.
  const read = (doc) => {
    if (doc) documents.toggle(doc.path, { returnFocus: true });
  };

  // Wraps an action on the ticket so a covering document steps back first.
  const onTicket = (run) => async () => {
    if (toValue(cover)) {
      await documents.close();
      await nextTick();
    }
    run();
  };

  const actions = {
    next: () => step(1),
    previous: () => step(-1),
    spec: () => read(toValue(docs).find((d) => d.kind === 'spec')),
    document: (key) => read(toValue(docs)[Number(key) - 1]),
    edit: onTicket(() => description.value?.edit()),
    move: onTicket(() => status.value?.open()),
    sprint: onTicket(() => crumbs.value?.open('sprint')),
    epic: onTicket(() => crumbs.value?.open('epic')),
    assignee: onTicket(() => fields.value?.openField('assignee')),
    priority: onTicket(() => fields.value?.openField('priority')),
    labels: onTicket(() => fields.value?.openField('labels')),
    copyLink: () => copyLink(),
    copyPath: () => copyPath(),
    more: onTicket(() => menu.value?.open()),
  };

  const onKey = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || e.repeat || !toValue(ticket)) return;
    if (isAnyOpen.value || document.querySelector('[data-popover]') || isTyping(e.target)) return;
    const row = findRow('drawer', e);
    if (!row?.action || (row.write && !canWrite.value)) return;
    e.preventDefault();
    actions[row.action](e.key);
  };

  document.addEventListener('keydown', onKey);
  onScopeDispose(() => document.removeEventListener('keydown', onKey));
};
