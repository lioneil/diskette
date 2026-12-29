import { writePage } from '@/api/wiki.js';
import { useToast } from '@/composables/useToast.js';

/**
 * The changes the board makes to wiki pages, each with its toast.
 *
 * @returns {{
 *   save: (path: string, content: string, hash: string) => Promise<{
 *     saved?: Awaited<ReturnType<typeof writePage>>,
 *     conflict?: import('@/api/client.js').ApiError,
 *     error?: import('@/api/client.js').ApiError,
 *   }>,
 * }} The function that writes a page over the version with that hash, or creates it with an empty one. A conflict is
 *   handed back for the writer to choose what happens next, and any other refusal shows as a toast.
 */
export const useWikiWrites = () => {
  const { toast } = useToast();

  const save = async (path, content, hash) => {
    try {
      const saved = await writePage(path, content, hash);
      toast(hash ? `Saved ${path}` : `Created ${path}`);
      return { saved };
    } catch (e) {
      if (e.status === 409) return { conflict: e };
      toast(e.message, 'warning');
      return { error: e };
    }
  };

  return { save };
};
