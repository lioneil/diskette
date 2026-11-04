import { useMeta } from './useMeta.js';
import { useToast } from './useToast.js';

/**
 * Copies text to the clipboard and says so. The clipboard can be refused (no permission, an insecure page), in which
 * case the text is shown so it can be copied by hand, or the failure message is said instead when given. Each copy
 * resolves to whether the clipboard took the text.
 *
 * @returns {{
 *   copy: (text: string, said: string, failed?: string) => Promise<boolean>,
 *   copyPath: (path: string) => Promise<boolean>,
 *   copyTicketLink: (code: string) => Promise<boolean>,
 * }} The function that copies text and says `said` (or `failed` when the clipboard is refused, the text shown when
 *   omitted), the function that copies a project file's path as an absolute one, as an editor or a terminal wants it,
 *   and the function that copies the address that opens a ticket on this board.
 */
export const useClipboard = () => {
  const { toast } = useToast();
  const { meta } = useMeta();

  const copy = async (text, said, failed = `Cannot reach the clipboard: ${text}`) => {
    try {
      await navigator.clipboard.writeText(text);
      toast(said);
      return true;
    } catch {
      toast(failed, 'warning');
      return false;
    }
  };

  // A project file's path, absolute, as an editor or a terminal wants it.
  const copyPath = (path) => {
    return copy(meta.value ? `${meta.value.dir}/${path}` : path, `Copied ${path.split('/').pop()}`);
  };

  // The address that opens a ticket on this board.
  const copyTicketLink = (code) => copy(`${window.location.origin}/board/${code}`, 'Link copied');

  return { copy, copyPath, copyTicketLink };
};
