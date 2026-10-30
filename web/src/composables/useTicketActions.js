import { toValue } from 'vue';
import { useConfirm } from '@/composables/useConfirm.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

const ITEMS = [
  { key: 'archive', label: 'Archive', glyph: 'archive' },
  { key: 'delete', label: 'Delete permanently', glyph: 'trash-2', danger: true },
];

// The actions of the drawer's header menu, each with the key of its glyph. Each asks first, and closes the drawer once the ticket is gone.
export function useTicketActions(ticket, writes) {
  const { ask } = useConfirm();
  const { close } = useTicketRoute();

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

  function run(key) {
    const { code } = toValue(ticket);
    return key === 'archive' ? archive(code) : remove(code);
  }

  return { items: ITEMS, run };
}
