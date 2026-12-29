import { computed, nextTick, onScopeDispose, ref, shallowRef } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { renamePage } from '@/api/wiki.js';
import { useMeta } from '@/composables/useMeta.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useToast } from '@/composables/useToast.js';
import { useWikiAddress } from '@/composables/useWikiAddress.js';
import { useWikiEditing } from '@/composables/useWikiEditing.js';
import { useWikiPageName } from '@/composables/useWikiPageName.js';
import { useWikiPages } from '@/composables/useWikiPages.js';
import { useWikiTree } from '@/composables/useWikiTree.js';

const RESERVED = ['home', 'sidebar', 'footer'];

// The dialog's state is shared by the menus, the F2 key, the dialog and the page under it.
const from = ref('');
const typed = ref('');
// A message shows once the name is typed in or Rename is pressed.
const isTouched = ref(false);
const refusal = ref('');
const isBusy = ref(false);
/** @type {import('vue').ShallowRef<Awaited<ReturnType<typeof renamePage>> | null>} */
const result = shallowRef(null);
// The old path of the page this board is renaming, which is not reported as moved or deleted meanwhile.
const renaming = ref('');
// The new path of a renamed page that was not the open one, whose row takes the focus.
let stayedFor = '';

const linkCount = (count) => (count === 1 ? '1 link' : `${count} links`);

// What a rename did, as the toast and the result say it.
const summaryOf = ({ from: old, page, links }) =>
  `Renamed ${old} to ${page.path}${links ? `, ${linkCount(links)} updated` : ''}`;

// What is left for the writer to look at, empty for a clean rename.
const warningOf = ({ failed, retargeted }) => {
  const parts = [];
  if (failed.length) {
    const files = failed.length === 1 ? '1 file' : `${failed.length} files`;
    const path = failed.length === 1 ? `: ${failed[0].path}` : '';
    parts.push(`${files} could not be updated${path}`);
  }
  if (retargeted.length) {
    const verb = retargeted.length === 1 ? 'opens' : 'open';
    parts.push(`${linkCount(retargeted.length)} now ${verb} another page`);
  }
  return parts.length ? `Renamed, but ${parts.join(' and ')}` : '';
};

/**
 * The Rename page dialog and what follows a rename. The dialog opens with the page's path, checks the name as it is
 * typed and shows the server's refusal in its field. It stays open with the lists when a file could not be updated or a
 * link now opens another page. It is called from a component's setup, for the router.
 *
 * @param {boolean} [isDialog] - Given by the dialog itself, which closes when its component goes.
 * @returns {{
 *   isOpen: import('vue').ComputedRef<boolean>,
 *   name: import('vue').WritableComputedRef<string>,
 *   error: import('vue').ComputedRef<string>,
 *   isBusy: import('vue').Ref<boolean>,
 *   result: import('vue').ShallowRef<Awaited<ReturnType<typeof renamePage>> | null>,
 *   summary: import('vue').ComputedRef<string>,
 *   renaming: import('vue').Ref<string>,
 *   open: (path: string) => Promise<void>,
 *   close: () => Promise<void>,
 *   submit: () => Promise<void>,
 * }} Whether the dialog is open, the typed name, the message under it, whether the page is being renamed, the answer
 *   that has something to report (null before), the line that says what was renamed, the old path of the page being
 *   renamed (empty while none is), the function that opens the dialog after asking about a changed edit, the function
 *   that closes it, and the function that renames the page.
 */
export const useWikiRename = (isDialog = false) => {
  const { canWrite } = useMeta();
  const overlay = useOverlay();
  const route = useRoute();
  const router = useRouter();
  const { current } = useWikiAddress();
  const { pages, load, routeFor } = useWikiPages();
  const { target, leave, focusPage } = useWikiEditing();
  const { problem, tidy } = useWikiPageName();
  const { reveal } = useWikiTree();
  const { toast } = useToast();

  const isOpen = computed(() => overlay.active.value === 'wiki-rename');

  // Why the page cannot take this name, or empty when it can.
  const check = (value) => {
    // Asked first, since the wiki's own pages of these names would answer that the page already exists.
    if (RESERVED.includes(tidy(value).toLowerCase())) return 'The names home, sidebar and footer are reserved';
    return problem(
      value,
      pages.value.filter((page) => page.path !== from.value),
    );
  };

  const name = computed({
    get: () => typed.value,
    set: (value) => {
      typed.value = value;
      isTouched.value = true;
      refusal.value = '';
    },
  });
  // The renamed page joins the list before the dialog closes, so nothing is checked while it does.
  const error = computed(() => {
    if (!isTouched.value || isBusy.value) return '';
    return refusal.value || check(typed.value);
  });
  const summary = computed(() => (result.value ? summaryOf(result.value) : ''));

  const open = async (path) => {
    if (!canWrite.value || overlay.isAnyOpen.value || isBusy.value) return;
    if (pages.value.find((page) => page.path === path)?.reserved) return;
    // A menu that was picked from closes first, so the dialog hands the focus back to what opened the menu.
    await nextTick();
    // The sidebar or the footer can be edited over the open page.
    if ((current.value === path || target.value === path) && !(await leave())) return;
    await nextTick();
    from.value = path;
    typed.value = path;
    isTouched.value = false;
    refusal.value = '';
    result.value = null;
    overlay.open('wiki-rename');
  };

  // Puts the focus on the row of a page that was renamed while another one is open. On a phone the rows are in a closed
  // sheet, so the button that opens it takes the focus.
  const focusRenamed = (path) => {
    // A folder's README is the folder's row, whose key ends with a slash.
    const key = path.endsWith('/README') ? path.slice(0, -'README'.length) : path;
    const row = path && document.querySelector(`[role="treeitem"][data-key="${CSS.escape(key)}"]`);
    const element = /** @type {HTMLElement | null} */ (
      row || (path && document.querySelector('[data-wiki-pages-button]'))
    );
    if (element) element.focus();
    else focusPage();
  };

  const close = async () => {
    const isDone = !!result.value;
    overlay.close({ restore: !isDone });
    await nextTick();
    if (isDone) {
      focusRenamed(stayedFor);
      return;
    }
    // What opened the dialog can be gone, as the menu button of a page that was moved meanwhile.
    const at = document.activeElement;
    if (at === document.body || at?.closest('[role="dialog"]')) focusPage();
  };

  // A dialog left open behind the wiki would keep the board's keys off.
  if (isDialog) {
    onScopeDispose(() => {
      if (isOpen.value) overlay.close({ restore: false });
    });
  }

  // Takes the reader where the rename leaves them, and reports it.
  const finish = async (answer, wasOpen) => {
    const path = answer.page.path;
    const warning = warningOf(answer);
    // The dialog can be closed while the request is on its way, and the focus is then left where the reader has it.
    const isShown = isOpen.value;
    stayedFor = wasOpen ? '' : path;
    if (isShown && !warning) overlay.close({ restore: false });
    if (wasOpen) {
      // An address that stays the same, as a folder's can, opens no page to take the focus.
      if (await router.replace(routeFor(path))) focusPage();
    } else {
      reveal(path);
      await nextTick();
      if (isShown && !warning) focusRenamed(path);
    }
    if (!warning) {
      toast(summaryOf(answer));
      return;
    }
    toast(warning, 'warning', { long: true });
    if (!isOpen.value) return;
    result.value = answer;
    await nextTick();
    /** @type {HTMLElement | null} */ (document.querySelector('[data-wiki-rename-close]'))?.focus();
  };

  const focusField = async () => {
    await nextTick();
    if (isOpen.value) {
      /** @type {HTMLElement | null} */ (document.querySelector('[data-wiki-rename-name]'))?.focus();
    }
  };

  const submit = async () => {
    if (isBusy.value || result.value) return;
    const wanted = tidy(typed.value);
    if (wanted === from.value) {
      await close();
      return;
    }
    isTouched.value = true;
    if (check(typed.value)) {
      await focusField();
      return;
    }
    const path = from.value;
    const address = route.path;
    const wasOpen = current.value === path;
    refusal.value = '';
    isBusy.value = true;
    renaming.value = path;
    try {
      const answer = await renamePage(path, wanted).catch((e) => {
        refusal.value = e.status === 404 ? 'Page not found' : e.message;
      });
      if (answer) {
        await load();
        await finish(answer, wasOpen && route.path === address);
      }
    } finally {
      renaming.value = '';
      isBusy.value = false;
    }
    if (refusal.value) await focusField();
  };

  return { isOpen, name, error, isBusy, result, summary, renaming, open, close, submit };
};
