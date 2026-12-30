import { computed, nextTick, onScopeDispose, ref, shallowRef, toValue, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useEditGuard } from '@/composables/useEditGuard.js';
import { useEditSession } from '@/composables/useEditSession.js';
import { useMeta } from '@/composables/useMeta.js';
import { useToast } from '@/composables/useToast.js';
import { useWikiEditing } from '@/composables/useWikiEditing.js';
import { useWikiFile } from '@/composables/useWikiFile.js';
import { useWikiPageEditor } from '@/composables/useWikiPageEditor.js';
import { useWikiPages } from '@/composables/useWikiPages.js';
import { useWikiWrites } from '@/composables/useWikiWrites.js';

// The two pages that show beside every other one, and what the editor and its notices call them.
const PARTS = {
  sidebar: { name: 'sidebar', label: 'Sidebar', said: 'The sidebar' },
  footer: { name: 'footer', label: 'Footer', said: 'The footer' },
};
const PAGE = { name: 'page', label: 'Page', said: 'This page' };

// The text with CRLF line endings when every line of the one it was edited from has them, since a browser's text field
// and the visual editor both give LF.
const withEndingsOf = (from, text) =>
  from.includes('\r\n') && !/(^|[^\r])\n/.test(from) ? text.replace(/\r?\n/g, '\r\n') : text;

/**
 * The edit of one wiki page at a time: opening the Markdown editor on it, the edit session, the choices a change on
 * disk leaves, and where the focus goes afterwards. Only a save writes. The editor reads it through useWikiPageEditor.
 *
 * @param {object} view - What the edit works in.
 * @param {import('vue').MaybeRefOrGetter<HTMLElement | null | undefined>} view.scroller - The element that scrolls the
 *   page, and with it the editor.
 * @param {() => void} view.focusHeading - Focuses the page's heading once the page is back on screen.
 * @param {(code: string) => void} view.focusTicketLink - Focuses the page's link to a ticket.
 * @returns {{
 *   isEditing: import('vue').Ref<boolean>,
 *   focusPage: () => void,
 *   focusLink: (code: string) => void,
 * }} Whether the editor is open, and the functions that focus the page's heading or its link to a ticket (the cursor
 *   goes back in the text while the editor covers them).
 */
export const useWikiEdit = ({ scroller, focusHeading, focusTicketLink }) => {
  const { canWrite } = useMeta();
  const { target, register } = useWikiEditing();
  const writes = useWikiWrites();
  const { pages, load } = useWikiPages();
  const route = useRoute();
  const file = useWikiFile(target);
  const { toast } = useToast();
  const isEditing = ref(false);
  /**
   * @type {import('vue').ShallowRef<{
   *   focus: (at?: 'start' | null) => Promise<void>,
   *   text: () => string,
   *   isChanged: () => boolean,
   *   fill: (value: string) => Promise<void>,
   * } | null>}
   */
  const editor = shallowRef(null);
  const names = computed(() => PARTS[target.value] ?? PAGE);
  let isOpening = false;
  // Whether the last refused save found no file to write over.
  let isGone = false;
  // Where the page under a sidebar or footer edit was scrolled to.
  let under = null;

  const session = useEditSession({
    get name() {
      return names.value.name;
    },
    replaceMessage: 'Your changes to this page are lost.',
    // A sidebar or footer that does not exist yet opens as an empty text with no hash, which a save creates.
    read: () => {
      const page = file.page.value;
      return page ? { hash: page.hash, value: page.content } : { hash: '', value: '' };
    },
    save: async (content, hash, _said, isRestore) => {
      const path = target.value;
      const result = await writes.save(path, withEndingsOf(session.base.value.value, content), hash, isRestore);
      isGone = result.conflict?.hash === '';
      if (result.saved) {
        // A page that the list does not hold yet has no address to show it under.
        if (!pages.value.some((page) => page.path === path)) await load();
        file.show(result.saved);
      }
      return result;
    },
  });

  // A save leaves the session idle before the editor closes, and its text no longer counts as unsaved.
  const isUnsaved = () => isEditing.value && session.state.value !== 'idle' && (editor.value?.isChanged() ?? false);
  useEditGuard(session, isUnsaved, true);

  const attach = (instance) => {
    editor.value = instance;
  };

  const focus = () => editor.value?.focus(null);
  const focusPage = () => (isEditing.value ? focus() : focusHeading());
  const focusLink = (code) => (isEditing.value ? focus() : focusTicketLink(code));

  const close = () => {
    session.finish();
    isEditing.value = false;
    target.value = '';
  };

  // Closes the edit and leaves the reader on the page: at its heading, and where it was under a sidebar or footer.
  const done = async () => {
    const top = under;
    close();
    await nextTick();
    const element = toValue(scroller);
    if (element && top !== null) element.scrollTop = top;
    focusHeading();
  };

  const leave = async () => {
    await session.settled();
    if (isUnsaved() && !(await session.confirmDiscard())) return false;
    close();
    return true;
  };

  // Resolves once the file of the page being opened has answered.
  const loaded = () =>
    new Promise((resolve) => {
      if (file.state.value !== 'loading') {
        resolve();
        return;
      }
      const stop = watch(file.state, () => {
        stop();
        resolve();
      });
    });

  const open = async (path) => {
    if (!canWrite.value || isOpening) return;
    if (isEditing.value && target.value === path) {
      focus();
      return;
    }
    isOpening = true;
    try {
      if (!(await leave())) return;
      target.value = path;
      // Loaded before the editor shows, so its frame never stands empty while the chunk is fetched.
      await import('@/composables/useEditorKit.js');
      await nextTick();
      await loaded();
      // Another page opened meanwhile.
      if (target.value !== path) return;
      const isPart = path in PARTS;
      if (file.state.value !== 'ready' && !(isPart && file.state.value === 'missing')) {
        toast(file.error.value, 'warning');
        close();
        return;
      }
      const element = toValue(scroller);
      const top = element?.scrollTop ?? 0;
      under = isPart ? top : null;
      session.start();
      isEditing.value = true;
      await nextTick();
      // Resolves once the editor's text is in place, which the scroll position has to wait for.
      await editor.value?.focus();
      if (element) element.scrollTop = isPart ? 0 : top;
    } finally {
      isOpening = false;
    }
  };

  register({ open, leave, focusPage });

  // Sends the edit and closes once it is saved. A refusal returns the cursor to the text: the button that was pressed
  // may be off or gone by then, and a letter typed with the focus on the page or on a button runs a shortcut.
  const send = async (request) => {
    const path = target.value;
    const isSaved = await request();
    if (target.value !== path) return;
    if (isSaved) {
      await done();
      return;
    }
    if (isGone) session.state.value = 'deleted';
    await nextTick();
    const { activeElement, body } = document;
    if (activeElement === body || toValue(scroller)?.contains(activeElement)) focus();
  };

  const save = async (text) => {
    if (!editor.value.isChanged()) {
      await done();
      return;
    }
    await send(() => session.save(text, ''));
  };

  const discard = async () => {
    // A save in flight answers first, and one that went through leaves nothing to ask about.
    await session.settled();
    if (!isEditing.value) return;
    if (!isUnsaved() || (await session.confirmDiscard())) await done();
  };

  const drop = () => done();

  const keep = () => send(() => session.keepMine(editor.value.text(), ''));

  const take = () => {
    session.takeTheirs();
    return done();
  };

  const copy = async () => {
    if (await session.copyMine(editor.value.text())) await done();
  };

  const reload = async () => {
    const fresh = await session.reload(editor.value.text());
    if (fresh === null) return;
    await editor.value?.fill(fresh);
    // The Reload button goes with its notice.
    focus();
  };

  // What happened to the file under the open edit. A save in flight settles first, so its own change is not taken for
  // another writer's.
  watch([file.state, () => file.page.value?.hash], async () => {
    if (!isEditing.value) return;
    const path = target.value;
    await session.settled();
    if (!isEditing.value || target.value !== path) return;
    if (file.state.value === 'deleted') session.state.value = 'deleted';
    else if (file.state.value === 'ready' && session.state.value !== 'conflict') {
      session.state.value = file.page.value.hash === session.base.value.hash ? 'editing' : 'changed';
    }
  });

  // Another page opening ends the edit, which the guard has already asked about.
  watch(
    () => route.path,
    () => {
      if (target.value) close();
    },
  );
  onScopeDispose(close);

  const { state, base, theirs, isSaving } = session;
  useWikiPageEditor().share({
    names,
    state,
    base,
    theirs,
    isSaving,
    attach,
    save,
    discard,
    drop,
    keep,
    take,
    copy,
    reload,
  });

  return { isEditing, focusPage, focusLink };
};
