import { nextTick, shallowRef } from 'vue';
import { NavigationFailureType, isNavigationFailure, useRouter } from 'vue-router';
import { deletePage, writePage } from '@/api/wiki.js';
import { useConfirmDialog } from '@/composables/useConfirmDialog.js';
import { useToast } from '@/composables/useToast.js';
import { useWikiAddress } from '@/composables/useWikiAddress.js';
import { useWikiEditing } from '@/composables/useWikiEditing.js';
import { useWikiPageName } from '@/composables/useWikiPageName.js';
import { useWikiPages } from '@/composables/useWikiPages.js';

// Whether a page is being created, so a second press does not ask for the same page again.
let isCreating = false;
// The open page this board deleted last, which the page on screen stops following.
/** @type {import('vue').ShallowRef<{ path: string } | null>} */
const deleted = shallowRef(null);

/**
 * The changes the board makes to wiki pages, each with its toast. It is called from a component's setup, for the router.
 *
 * @returns {{
 *   save: (path: string, content: string, hash: string, isRestore?: boolean) => Promise<{
 *     saved?: Awaited<ReturnType<typeof writePage>>,
 *     conflict?: import('@/api/client.js').ApiError,
 *     error?: import('@/api/client.js').ApiError,
 *   }>,
 *   create: (path: string, options?: {
 *     onRefusal?: (message: string) => void,
 *     onWritten?: () => void,
 *     onStayed?: () => unknown,
 *   }) => Promise<boolean>,
 *   remove: (path: string) => Promise<void>,
 *   deleted: import('vue').ShallowRef<{ path: string } | null>,
 * }} The function that writes a page over the version with that hash, or creates it with an empty one (writing back a
 *   removed page at its own path when `isRestore` is set). A conflict is
 *   handed back for the writer to choose what happens next, and any other refusal shows as a toast. `create` writes a
 *   new page with its heading, opens the editor on it and resolves false when nothing was created: `onRefusal` takes
 *   the server's message, a toast when omitted, and `onWritten` is called once the file exists, before the editor
 *   opens. An edit that is kept can refuse the move to the new page: `onStayed` is then called, with the page created
 *   and the reader where they were. A reader who goes elsewhere before the move is done gets no editor. `remove` asks, then deletes a page, and `deleted` changes once the open one is gone.
 */
export const useWikiWrites = () => {
  const { toast } = useToast();
  const router = useRouter();
  const { current } = useWikiAddress();
  const { load, put, routeFor } = useWikiPages();
  const { target, edit, leave, focusPage } = useWikiEditing();
  const { headingOf, tidy } = useWikiPageName();
  const { ask } = useConfirmDialog();
  const refused = (message) => toast(message, 'warning');

  const save = async (path, content, hash, isRestore = false) => {
    try {
      const saved = await writePage(path, content, hash, isRestore);
      toast(hash ? `Saved ${path}` : `Created ${path}`);
      return { saved };
    } catch (e) {
      if (e.status === 409) return { conflict: e };
      refused(e.message);
      return { error: e };
    }
  };

  /**
   * Creates a page.
   *
   * @param {string} path - The name of the new page.
   * @param {{ onRefusal?: (message: string) => void, onWritten?: () => void, onStayed?: () => unknown }} [options] - What
   *   the caller takes.
   * @returns {Promise<boolean>} Whether the page was created.
   */
  const create = async (path, { onRefusal = refused, onWritten = undefined, onStayed = undefined } = {}) => {
    if (isCreating) return false;
    isCreating = true;
    try {
      let page;
      try {
        page = await writePage(path, `# ${headingOf(tidy(path))}`);
      } catch (e) {
        onRefusal(e.message);
        return false;
      }
      onWritten?.();
      await load();
      put(page);
      const failure = await router.push(routeFor(page.path));
      // An edit elsewhere can refuse the move, which leaves the reader where they were.
      const isStaying = isNavigationFailure(failure, NavigationFailureType.aborted);
      // A canceled move means the reader went elsewhere, and no editor waits for them.
      if (!failure || isNavigationFailure(failure, NavigationFailureType.duplicated)) await edit(page.path);
      toast(`Created ${page.path}`);
      if (isStaying) await onStayed?.();
      return true;
    } finally {
      isCreating = false;
    }
  };

  const remove = async (path) => {
    // A menu that was picked from closes first, so the question hands the focus back to what opened the menu.
    await nextTick();
    const wasOpen = current.value === path;
    // Leaving the deleted page ends whatever is edited over it, the sidebar or the footer included.
    if ((wasOpen || target.value === path) && !(await leave())) return;
    const isConfirmed = await ask({
      title: `Delete ${path}?`,
      message: `The file docs/wiki/${path}.md is removed. Links to it stop working.`,
      action: 'Delete',
      actionColor: 'error',
    });
    if (!isConfirmed) {
      await nextTick();
      // The editor's button that had the focus is gone when the question about its edit closed it.
      if (document.activeElement === document.body) focusPage();
      return;
    }
    try {
      await deletePage(path);
    } catch (e) {
      refused(e.message);
      return;
    }
    toast(`Deleted ${path}`);
    if (wasOpen) {
      await load();
      await router.push('/wiki');
      // On the wiki's own address the push changes nothing, so the page is told to let go of the file.
      deleted.value = { path };
    }
    focusPage();
  };

  return { save, create, remove, deleted };
};
