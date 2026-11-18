import { useBoard } from '@/composables/useBoard.js';
import { useConfirmDialog } from '@/composables/useConfirmDialog.js';
import { useEpicProgress } from '@/composables/useEpicProgress.js';

const PLAIN_ARCHIVE_MESSAGE = 'It moves to the archived column, hidden from the board.';

/**
 * The confirmations before a ticket is archived or deleted, shared by the drawer and the Planning row menu. Each asks
 * first, runs the write on a yes and resolves whether the ticket is gone. The archive confirmation of an epic with
 * tickets says they keep it as their epic, counting them as the Epics card does, with the hidden columns left out.
 *
 * @param {{ archive: (code: string) => Promise<boolean>, remove: (code: string) => Promise<boolean> }} writes - The
 *   ticket write store from `useTicketWrites`.
 * @returns {{
 *   confirmArchive: (code: string) => Promise<boolean>,
 *   confirmDelete: (code: string) => Promise<boolean>,
 * }} The archive and delete confirmations; each resolves true only when the write went through.
 */
export const useTicketRemoval = (writes) => {
  const { ask } = useConfirmDialog();
  const { tickets } = useBoard();
  const { progressOf } = useEpicProgress();

  const archiveMessage = (code) => {
    if (tickets.value.find((t) => t.code === code)?.type !== 'epic') return PLAIN_ARCHIVE_MESSAGE;
    const { total } = progressOf(code);
    if (total === 0) return PLAIN_ARCHIVE_MESSAGE;
    return total === 1 ? 'Its ticket keeps it as its epic.' : `Its ${total} tickets keep it as their epic.`;
  };

  const confirmArchive = async (code) => {
    const ok = await ask({
      title: `Archive ${code}?`,
      message: archiveMessage(code),
      action: 'Archive',
    });
    return ok && (await writes.archive(code));
  };

  const confirmDelete = async (code) => {
    const ok = await ask({
      title: `Delete ${code} permanently?`,
      message: "This removes the ticket's folder with its documents and comments.",
      action: 'Delete',
      typed: code,
    });
    return ok && (await writes.remove(code));
  };

  return { confirmArchive, confirmDelete };
};
