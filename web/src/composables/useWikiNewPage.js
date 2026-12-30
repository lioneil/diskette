import { computed, nextTick, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useMeta } from '@/composables/useMeta.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useWikiAddress } from '@/composables/useWikiAddress.js';
import { useWikiEditing } from '@/composables/useWikiEditing.js';
import { useWikiPageName } from '@/composables/useWikiPageName.js';
import { useWikiPages } from '@/composables/useWikiPages.js';
import { useWikiWrites } from '@/composables/useWikiWrites.js';

// The dialog's state is shared by the header's button, the dialog and the N key.
const typed = ref('');
// A message shows once the name is typed in or Create is pressed.
const isTouched = ref(false);
const refusal = ref('');
const isBusy = ref(false);
// The address of the link that opened the dialog, empty when a button or a key did, with the text that held the link
// and the link's place among the links of that text to the same address.
let openedBy = '';
/** @type {Element | null | undefined} */
let openedIn = null;
let openedAt = 0;

// The links of the opener's text to its address.
const openerLinks = () => [...(openedIn?.querySelectorAll(`a[href="${CSS.escape(openedBy)}"]`) ?? [])];

/**
 * The New page dialog. It opens with the open page's folder, or with the missing page's on an address that has none,
 * checks the name as it is typed and shows the server's refusal in its field. It is called from a component's setup.
 *
 * @returns {{
 *   isOpen: import('vue').ComputedRef<boolean>,
 *   name: import('vue').WritableComputedRef<string>,
 *   error: import('vue').ComputedRef<string>,
 *   isBusy: import('vue').Ref<boolean>,
 *   open: (given?: string) => Promise<void>,
 *   close: () => Promise<void>,
 *   submit: () => Promise<void>,
 * }} Whether the dialog is open, the typed name, the message under it, whether the page is being created, the function
 *   that opens the dialog (with a name filled in when one is given) after asking about a changed edit, the function
 *   that closes it, and the function that creates the page.
 */
export const useWikiNewPage = () => {
  const { canWrite } = useMeta();
  const overlay = useOverlay();
  const route = useRoute();
  const { current } = useWikiAddress();
  const { pages } = useWikiPages();
  const { leave } = useWikiEditing();
  const { create } = useWikiWrites();
  const { problem, tidy, folderOf } = useWikiPageName();

  const isOpen = computed(() => overlay.active.value === 'wiki-page');
  const name = computed({
    get: () => typed.value,
    set: (value) => {
      typed.value = value;
      isTouched.value = true;
      refusal.value = '';
    },
  });
  // The page that is being created joins the list before the dialog closes, so nothing is checked while it is.
  const error = computed(() => {
    if (!isTouched.value || isBusy.value) return '';
    return refusal.value || problem(typed.value, pages.value);
  });

  const open = async (given = '') => {
    if (!canWrite.value || isOpen.value) return;
    if (!(await leave())) return;
    // The question about an edit hands the focus back before the dialog records what had it.
    await nextTick();
    const address = current.value || [route.params.path].flat().filter(Boolean).join('/');
    typed.value = given || folderOf(address);
    isTouched.value = false;
    refusal.value = '';
    const held = /** @type {HTMLElement} */ (document.activeElement);
    openedBy = held?.getAttribute('href') ?? '';
    openedIn = openedBy ? held.closest('.markdown') : null;
    openedAt = openerLinks().indexOf(held);
    overlay.open('wiki-page');
  };

  // Gives the focus back to the link after a page was created from it and the reader stayed. The link was drawn anew
  // once the page existed, so it is found by its address.
  const focusOpener = async () => {
    await nextTick();
    if (openedBy) {
      /** @type {HTMLElement | null} */ (document.querySelector(`a[href="${CSS.escape(openedBy)}"]`))?.focus();
    }
  };

  const close = async () => {
    overlay.close();
    await nextTick();
    // What opened the dialog can be gone, as the button of an editor that closed for it, or a link whose text was drawn
    // anew. The focus is then on the page, or still in the dialog as it fades out.
    const at = document.activeElement;
    if (at === document.body || at?.closest('[role="dialog"]')) {
      const link = openedIn?.isConnected ? openerLinks()[openedAt] : undefined;
      /** @type {HTMLElement | null} */ (link ?? document.querySelector('[data-wiki-new-page]'))?.focus();
    }
  };

  const submit = async () => {
    if (isBusy.value) return;
    isTouched.value = true;
    if (problem(typed.value, pages.value)) return;
    isBusy.value = true;
    try {
      await create(tidy(typed.value), {
        onRefusal: (message) => {
          refusal.value = message;
        },
        // The editor takes the focus next, so the dialog closes without handing it back.
        onWritten: () => {
          if (isOpen.value) overlay.close({ restore: false });
        },
        onStayed: focusOpener,
      });
    } finally {
      isBusy.value = false;
    }
    await nextTick();
    // The Create button lost the focus while it was off.
    if (isOpen.value && document.activeElement === document.body) {
      /** @type {HTMLElement | null} */ (document.querySelector('[data-wiki-page-name]'))?.focus();
    }
  };

  return { isOpen, name, error, isBusy, open, close, submit };
};
