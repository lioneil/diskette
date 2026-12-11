import { useBoard } from '@/composables/useBoard.js';
import { useConfirmDialog } from '@/composables/useConfirmDialog.js';
import { useEpicProgress } from '@/composables/useEpicProgress.js';
import { useFormat } from '@/composables/useFormat.js';

const PLAIN_ARCHIVE_MESSAGE = 'It moves to the archived column, hidden from the board.';
const PLAIN_ARCHIVE_ALL_MESSAGE = 'They move to the archived column, hidden from the board.';

/**
 * The confirmations before a ticket is archived or deleted, used by the drawer, the board card menu, the Epics menu, the
 * Planning row menu and the selection batches of both pages. Each asks first, runs the write on a yes and resolves
 * whether the ticket is gone. The archive confirmation of an epic with tickets says they keep it as their epic,
 * counting them as the Epics card does, with the hidden columns left out.
 *
 * @param {{ archive: (code: string) => Promise<boolean | object>, remove: (code: string) => Promise<boolean | object> }} writes - The
 *   ticket write store from `useTicketWrites`.
 * @returns {{
 *   confirmArchive: (code: string) => Promise<boolean>,
 *   confirmDelete: (code: string) => Promise<boolean>,
 *   confirmArchiveAll: (cards: { code: string, title: string, points?: number }[]) => Promise<boolean>,
 *   confirmDeleteAll: (cards: { code: string, title: string, points?: number }[]) => Promise<boolean>,
 * }} The archive and delete confirmations; each of the first two resolves true only when the write went through. The
 *   two for several tickets only ask, and resolve whether the user confirmed; one card gets the one-ticket question.
 */
export const useTicketRemoval = (writes) => {
  const { ask } = useConfirmDialog();
  const { tickets } = useBoard();
  const { progressOf } = useEpicProgress();
  const { count } = useFormat();

  const archiveMessage = (code) => {
    if (tickets.value.find((t) => t.code === code)?.type !== 'epic') return PLAIN_ARCHIVE_MESSAGE;
    const { total } = progressOf(code);
    if (total === 0) return PLAIN_ARCHIVE_MESSAGE;
    return total === 1 ? 'Its ticket keeps it as its epic.' : `Its ${total} tickets keep it as their epic.`;
  };

  // Asks whether to archive one ticket, with the epic note when it has tickets.
  const askArchive = (code) =>
    ask({
      title: `Archive ${code}?`,
      message: archiveMessage(code),
      action: 'Archive',
    });

  // Asks for the ticket's code to be typed before deleting it permanently.
  const askDelete = (code) =>
    ask({
      title: `Delete ${code} permanently?`,
      message: "This removes the ticket's folder with its documents and comments.",
      action: 'Delete',
      actionColor: 'error',
      typed: code,
    });

  const confirmArchive = async (code) => {
    const ok = await askArchive(code);
    return ok && (await writes.archive(code)) === true;
  };

  const confirmDelete = async (code) => {
    const ok = await askDelete(code);
    return ok && (await writes.remove(code)) === true;
  };

  const confirmArchiveAll = (cards) => {
    if (cards.length === 1) return askArchive(cards[0].code);
    return ask({
      title: `Archive ${count(cards.length, 'ticket')}?`,
      message: PLAIN_ARCHIVE_ALL_MESSAGE,
      action: 'Archive',
      items: cards,
    });
  };

  const confirmDeleteAll = (cards) => {
    if (cards.length === 1) return askDelete(cards[0].code);
    return ask({
      title: `Delete ${count(cards.length, 'ticket')} permanently?`,
      message: 'This removes their folders with their documents and comments.',
      action: 'Delete',
      actionColor: 'error',
      typed: String(cards.length),
      items: cards,
    });
  };

  return { confirmArchive, confirmDelete, confirmArchiveAll, confirmDeleteAll };
};
