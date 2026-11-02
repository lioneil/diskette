import { useConfirm } from '@/composables/useConfirm.js';

/**
 * The confirmations before a ticket is archived or deleted, shared by the drawer and the Planning row menu. Each asks
 * first, runs the write on a yes and resolves whether the ticket is gone.
 * @param {{ archive: (code: string) => Promise<boolean>, remove: (code: string) => Promise<boolean> }} writes - The
 *   ticket write store from `useTicketWrites`.
 * @returns {{
 *   confirmArchive: (code: string) => Promise<boolean>,
 *   confirmDelete: (code: string) => Promise<boolean>,
 * }} The archive and delete confirmations; each resolves true only when the write went through.
 */
export function useTicketRemoval(writes) {
  const { ask } = useConfirm();

  async function confirmArchive(code) {
    const ok = await ask({
      title: `Archive ${code}?`,
      message: 'It moves to the archived column, hidden from the board.',
      action: 'Archive',
    });
    return ok && (await writes.archive(code));
  }

  async function confirmDelete(code) {
    const ok = await ask({
      title: `Delete ${code} permanently?`,
      message: "This removes the ticket's folder with its documents and comments.",
      action: 'Delete',
      typed: code,
    });
    return ok && (await writes.remove(code));
  }

  return { confirmArchive, confirmDelete };
}
