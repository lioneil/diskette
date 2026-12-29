import { computed, onMounted, onScopeDispose, ref, shallowRef, toValue, watch } from 'vue';
import { useRoute } from 'vue-router';
import { listBacklinks } from '@/api/wiki.js';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useDebounce } from '@/composables/useDebounce.js';
import { useFolderStorage } from '@/composables/useFolderStorage.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useMeta } from '@/composables/useMeta.js';
import { useWikiBacklinkOpener } from '@/composables/useWikiBacklinkOpener.js';
import { useWikiPages } from '@/composables/useWikiPages.js';
import { PREFERENCES } from '@/preferences.js';

// The two pages that frame the others are named for what they are.
const PARTS = { sidebar: 'Sidebar', footer: 'Footer' };

/**
 * The row of each referrer: what it shows, its accessible name and its address. Pages of one title are told apart by
 * their paths.
 */
const toRows = (list, ticketRoute, routeFor) => {
  const nameOf = (item) => PARTS[item.page] ?? item.title;
  const counts = new Map();
  for (const item of list) {
    if (item.kind === 'page') counts.set(nameOf(item), (counts.get(nameOf(item)) ?? 0) + 1);
  }
  return list.map((item) => {
    if (item.kind === 'ticket') {
      const label = `Ticket ${item.code}, ${item.title}`;
      const { code, title, ticket_type: ticketType } = item;
      return { key: code, code, title, ticketType, path: '', label, to: ticketRoute(code) };
    }
    const title = nameOf(item);
    const path = counts.get(title) > 1 ? item.page : '';
    const label = path ? `Page ${title}, ${path}` : `Page ${title}`;
    return { key: item.page, code: '', title, ticketType: '', path, label, to: routeFor(item.page) };
  });
};

/**
 * The pages and tickets that link to a wiki page, for the section under its text. The list is asked for once the section
 * is on screen and open, or comes near the screen, and again when a page or a ticket changes. A reload that fails keeps
 * the list. The section is open in a wide window until the reader says otherwise, which this browser keeps per project.
 *
 * @param {import('vue').MaybeRefOrGetter<string>} path - The page's path, which stays the same for the caller's life.
 * @param {import('vue').MaybeRefOrGetter<HTMLElement | null | undefined>} section - The section, once it is mounted.
 * @returns {{
 *   items: import('vue').ComputedRef<Array<{
 *     key: string, code: string, title: string, ticketType: string, path: string, label: string,
 *     to: string | import('vue-router').RouteLocationRaw,
 *   }>>,
 *   state: import('vue').Ref<'loading' | 'ready' | 'error'>,
 *   isOpen: import('vue').ComputedRef<boolean>,
 *   toggle: () => void,
 *   retry: () => void,
 *   opened: (el: HTMLElement, code: string) => void,
 * }} The rows, whether the list is loading, ready or failed to load, whether the section is open, the functions that open
 *   or close it and load the list again, and the function that remembers the row that opened a ticket.
 */
export const useWikiBacklinks = (path, section) => {
  const route = useRoute();
  const { routeFor } = useWikiPages();
  const { announce } = useAnnounce();
  const { meta } = useMeta();
  const { opened, dropOpener } = useWikiBacklinkOpener();
  const { readFolder, saveFolder } = useFolderStorage(PREFERENCES.wikiBacklinks);
  const isPhone = useMediaQuery('(max-width: 760px)');
  /** @type {import('vue').ShallowRef<import('@/api/wiki.js').Backlink[]>} */
  const list = shallowRef([]);
  /** @type {import('vue').Ref<'loading' | 'ready' | 'error'>} */
  const state = ref('loading');
  /** @type {import('vue').Ref<boolean | null>} */
  const chosen = ref(null);
  let isRequested = false;
  let turn = 0;
  /** @type {IntersectionObserver | null} */
  let observer = null;

  const isOpen = computed(() => {
    const saved = meta.value?.dir ? readFolder(meta.value.dir) : undefined;
    return chosen.value ?? (typeof saved === 'boolean' ? saved : !isPhone.value);
  });

  const ticketRoute = (code) => ({ path: route.path, hash: route.hash, query: { ticket: code } });
  const items = computed(() => toRows(list.value, ticketRoute, routeFor));

  /** Fetches the list, and drops an answer that a newer turn overtook. */
  const load = async () => {
    isRequested = true;
    observer?.disconnect();
    const mine = ++turn;
    try {
      const got = await listBacklinks(toValue(path));
      if (mine !== turn) return;
      if (state.value === 'ready' && got.length !== list.value.length) announce(`Backlinks, ${got.length}`);
      list.value = got;
      state.value = 'ready';
    } catch {
      if (mine === turn && state.value !== 'ready') state.value = 'error';
    }
  };

  const toggle = () => {
    chosen.value = !isOpen.value;
    saveFolder(meta.value?.dir, chosen.value);
  };

  const retry = () => {
    // The Retry button goes away with the error, so the focus moves to the section's toggle.
    toValue(section)?.querySelector('button')?.focus();
    state.value = 'loading';
    load();
  };

  // The observer answers after the page is drawn, so the list is never asked for before the text is on screen.
  onMounted(() => {
    const element = toValue(section);
    observer = new IntersectionObserver(
      (entries) => {
        if (!isRequested && (isOpen.value || entries.some((entry) => entry.isIntersecting))) load();
      },
      { root: element.closest('.wiki-page-scroller'), rootMargin: '200px' },
    );
    observer.observe(element);
  });
  watch(isOpen, (open) => {
    if (open && !isRequested) load();
  });

  const { lastPage, lastEvent, reloaded } = useLiveUpdates();
  const later = useDebounce(load, 300);
  watch([lastPage, lastEvent, reloaded], () => {
    if (isRequested) later();
  });

  onScopeDispose(() => {
    observer?.disconnect();
    turn++;
    dropOpener();
  });

  return { items, state, isOpen, toggle, retry, opened };
};
