import { computed, nextTick, toValue } from 'vue';
import { useClipboard } from '@/composables/useClipboard.js';
import { useDrawerCollapse } from '@/composables/useDrawerCollapse.js';
import { useEpicProgress } from '@/composables/useEpicProgress.js';
import { useMeta } from '@/composables/useMeta.js';
import { useNewTicketModal } from '@/composables/useNewTicketModal.js';
import { useTicketRemoval } from '@/composables/useTicketRemoval.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

// Copying works on any board; archiving and deleting need write access. Each item names its glyph.
const COPY_ITEMS = [
  { key: 'link', label: 'Copy link', glyph: 'link' },
  { key: 'path', label: 'Copy file path', glyph: 'copy' },
];
const EPIC_ITEMS = [{ key: 'newTicket', label: 'New ticket in this epic', glyph: 'plus' }];
const EPIC_DELETE_HINT = 'Move its tickets to another epic first';
const WRITE_ITEMS = [
  { key: 'archive', label: 'Archive', glyph: 'archive' },
  { key: 'delete', label: 'Delete permanently', glyph: 'trash-2', danger: true },
];

/**
 * The actions of the drawer header's More actions menu. Copying works for every viewer; archiving and deleting ask
 * first, and close the drawer once the ticket is gone. An epic's menu starts with New ticket in this epic for a viewer
 * who can write. Delete permanently is disabled for an epic with tickets, with the reason as its hint, because the
 * server refuses that delete.
 *
 * @param {import('vue').MaybeRefOrGetter<{ code: string, path: string, type?: string }>} ticket - The open ticket.
 * @param {object | null} writes - The ticket's write store; null leaves out archive and delete.
 * @param {object} els - The menu's parts.
 * @param {import('vue').Ref} els.menu - The DropMenu, which exposes show(el).
 * @param {import('vue').Ref} els.trigger - The More actions button.
 * @returns {{
 *   items: import('vue').ComputedRef<object[]>,
 *   run: (key: string) => Promise<unknown>,
 *   open: () => void,
 * }} The menu's items, what a pick does, and a way to open the menu from a key.
 */
export const useTicketActions = (ticket, writes, { menu, trigger }) => {
  const { close } = useTicketRoute();
  const { copyPath, copyTicketLink } = useClipboard();
  const { canWrite } = useMeta();

  const { open: openNewTicket } = useNewTicketModal();
  const { expand } = useDrawerCollapse();
  const { progressOf } = useEpicProgress();

  const items = computed(() => {
    if (!canWrite.value || !writes) return COPY_ITEMS;
    const current = toValue(ticket);
    const isEpic = current?.type === 'epic';
    const hasTickets = isEpic && progressOf(current.code).total > 0;
    const write = WRITE_ITEMS.map((item) =>
      hasTickets && item.key === 'delete' ? { ...item, disabled: true, hint: EPIC_DELETE_HINT } : item,
    );
    return [...(isEpic ? EPIC_ITEMS : []), ...COPY_ITEMS, ...write];
  });

  const { confirmArchive, confirmDelete } = useTicketRemoval(writes);

  const archive = async (code) => {
    if (await confirmArchive(code)) close();
  };

  const remove = async (code) => {
    if (await confirmDelete(code)) close();
  };

  const run = async (key) => {
    const t = toValue(ticket);
    if (key === 'newTicket') {
      // The menu closes and returns focus to its button after the pick, so the modal opens then and records that button.
      await nextTick();
      expand('tickets');
      return openNewTicket('', { parent: t.code });
    }
    if (key === 'link') return copyTicketLink(t.code);
    if (key === 'path') return copyPath(t.path);
    return key === 'archive' ? archive(t.code) : remove(t.code);
  };

  /** Opens the menu under its button, as a click on it would. */
  const open = () => menu.value?.show(trigger.value?.$el);

  return { items, run, open };
};
