import { computed, toValue } from 'vue';
import { useClipboard } from '@/composables/useClipboard.js';
import { useMeta } from '@/composables/useMeta.js';
import { useTicketRemoval } from '@/composables/useTicketRemoval.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

// Copying works on any board; archiving and deleting need write access. Each item names its glyph.
const COPY_ITEMS = [
  { key: 'link', label: 'Copy link', glyph: 'link' },
  { key: 'path', label: 'Copy file path', glyph: 'copy' },
];
const WRITE_ITEMS = [
  { key: 'archive', label: 'Archive', glyph: 'archive' },
  { key: 'delete', label: 'Delete permanently', glyph: 'trash-2', danger: true },
];

/**
 * The actions of the drawer header's More actions menu. Copying works for every viewer; archiving and deleting ask
 * first, and close the drawer once the ticket is gone.
 *
 * @param {import('vue').MaybeRefOrGetter<{ code: string, path: string }>} ticket - The open ticket.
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

  const items = computed(() => (canWrite.value && writes ? [...COPY_ITEMS, ...WRITE_ITEMS] : COPY_ITEMS));

  const { confirmArchive, confirmDelete } = useTicketRemoval(writes);

  const archive = async (code) => {
    if (await confirmArchive(code)) close();
  };

  const remove = async (code) => {
    if (await confirmDelete(code)) close();
  };

  const run = async (key) => {
    const t = toValue(ticket);
    if (key === 'link') return copyTicketLink(t.code);
    if (key === 'path') return copyPath(t.path);
    return key === 'archive' ? archive(t.code) : remove(t.code);
  };

  /** Opens the menu under its button, as a click on it would. */
  const open = () => menu.value?.show(trigger.value?.$el);

  return { items, run, open };
};
