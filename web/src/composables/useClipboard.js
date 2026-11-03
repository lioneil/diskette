import { useMeta } from './useMeta.js';
import { useToast } from './useToast.js';

// Copies text to the clipboard and says so. The clipboard can be refused (no permission, an
// insecure page), in which case the text is shown so it can be copied by hand, or failed is said instead when given.
// Each copy resolves to whether the clipboard took the text.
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
