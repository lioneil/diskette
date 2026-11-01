import { computed, toValue } from 'vue';
import { useConfirm } from '@/composables/useConfirm.js';
import { useCopy } from '@/composables/useCopy.js';
import { useMeta } from '@/composables/useMeta.js';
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
export function useTicketActions(ticket, writes, { menu, trigger }) {
  const { ask } = useConfirm();
  const { close } = useTicketRoute();
  const { copyPath, copyTicketLink } = useCopy();
  const { canWrite } = useMeta();

  const items = computed(() => (canWrite.value && writes ? [...COPY_ITEMS, ...WRITE_ITEMS] : COPY_ITEMS));

  async function archive(code) {
    const ok = await ask({
      title: `Archive ${code}?`,
      message: 'It moves to the archived column, hidden from the board.',
      action: 'Archive',
    });
    if (ok && (await writes.archive(code))) close();
  }

  async function remove(code) {
    const ok = await ask({
      title: `Delete ${code} permanently?`,
      message: "This removes the ticket's folder with its documents and comments.",
      action: 'Delete',
      typed: code,
    });
    if (ok && (await writes.remove(code))) close();
  }

  async function run(key) {
    const t = toValue(ticket);
    if (key === 'link') return copyTicketLink(t.code);
    if (key === 'path') return copyPath(t.path);
    return key === 'archive' ? archive(t.code) : remove(t.code);
  }

  /** Opens the menu under its button, as a click on it would. */
  const open = () => menu.value?.show(trigger.value?.$el);

  return { items, run, open };
}
