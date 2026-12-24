import { computed, nextTick, ref, toValue, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useTicketOf } from '@/composables/useTicketOf.js';

/**
 * Which of the open ticket's documents the document drawer shows. The address names it (?doc=<path>), so a reload or
 * a shared link opens it again, and opening another ticket, whose address has no doc, closes it. Any component can
 * open, close or toggle it. The ticket drawer also passes its ticket and documents, and gets back the document shown
 * and whether the last change came from the reader on the ticket already on screen; it then announces each change,
 * and closes the drawer when a live update removes the file.
 *
 * @param {object} [drawer] - Given by the ticket drawer only.
 * @param {import('vue').MaybeRefOrGetter<{ code: string } | null>} [drawer.ticket] - The ticket on screen, or null while
 *   it loads.
 * @param {import('vue').MaybeRefOrGetter<Array<{ kind: string, path: string }>>} [drawer.docs] - Its documents.
 * @returns {{
 *   path: import('vue').ComputedRef<string>,
 *   doc: import('vue').ComputedRef<{ kind: string, path: string } | null>,
 *   isOpenedByReader: import('vue').Ref<boolean>,
 *   isOpen: (path: string) => boolean,
 *   open: (path: string) => Promise<void>,
 *   close: (options?: { returnFocus?: boolean }) => Promise<void>,
 *   toggle: (path: string, options?: { returnFocus?: boolean }) => Promise<void>,
 *   focusRow: (path: string) => void,
 * }} The open document and what changes it.
 */
export const useDocumentDrawer = ({ ticket = null, docs = [] } = {}) => {
  const route = useRoute();
  const router = useRouter();
  const { announce } = useAnnounce();
  const { isWiki } = useTicketOf();

  const path = computed(() => (typeof route.query.doc === 'string' ? route.query.doc : ''));
  const doc = computed(() => toValue(docs).find((d) => d.path === path.value) ?? null);
  const isOpenedByReader = ref(false);

  const isOpen = (p) => path.value === p;

  // Names p as the address's doc, or removes doc when p is empty, keeping the rest of the query.
  const go = (p) => {
    const rest = Object.fromEntries(Object.entries(route.query).filter(([k]) => k !== 'doc'));
    // On the wiki the address's heading belongs to the page under the drawer, so it stays.
    const heading = isWiki(route) ? { hash: route.hash } : {};
    return router.replace({ path: route.path, ...heading, query: p ? { ...rest, doc: p } : rest });
  };

  /** Focuses a document's row in the Documents section, when it is on the page. */
  const focusRow = (p) => {
    /** @type {HTMLElement[]} */ ([...document.querySelectorAll('[data-doc-path]')])
      .find((el) => el.dataset.docPath === p)
      ?.focus();
  };

  /** Opens the document at p, unless it is the one open. */
  const open = async (p) => {
    if (!isOpen(p)) await go(p);
  };

  /** Closes the document drawer, and with returnFocus puts the focus on the row of the document it showed. */
  const close = async ({ returnFocus = false } = {}) => {
    const was = path.value;
    if (!was) return;
    await go('');
    if (!returnFocus) return;
    await nextTick();
    focusRow(was);
  };

  /** Closes the document at p when it is open, else opens it. */
  const toggle = (p, options) => (isOpen(p) ? close(options) : open(p));

  if (ticket) {
    watch(
      [() => toValue(ticket)?.code ?? '', () => doc.value?.path ?? '', () => doc.value?.kind ?? ''],
      ([code, now, kind], [was, , wasKind]) => {
        isOpenedByReader.value = code !== '' && code === was;
        if (!isOpenedByReader.value) return;
        if (now) announce(`Reading the ${kind}`);
        else if (path.value) {
          announce(`Closed the ${wasKind}: its file was removed`);
          close();
        } else announce(`Closed the ${wasKind}`);
      },
    );
  }

  return { path, doc, isOpenedByReader, isOpen, open, close, toggle, focusRow };
};
