import { computed, effectScope, ref, watch } from 'vue';
import { listPages } from '@/api/wiki.js';
import { useDebounce } from '@/composables/useDebounce.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';

/** @type {import('vue').Ref<import('@/api/wiki.js').WikiPage[]>} */
const pages = ref([]);
const isLoaded = ref(false);
const hasFailed = ref(false);
// A failed reload keeps the list that loaded before, so only a list that never loaded is an error.
const state = computed(() => {
  if (isLoaded.value) return pages.value.length ? 'ready' : 'empty';
  return hasFailed.value ? 'error' : 'loading';
});

// Whether a caller has asked for the list. Until then a live event has nothing to bring up to date.
let isWanted = false;
let latest = 0;

// Only the latest request writes, so a slow earlier answer never replaces a newer list.
const load = async () => {
  isWanted = true;
  const mine = ++latest;
  hasFailed.value = false;
  try {
    const list = await listPages();
    if (mine !== latest) return;
    pages.value = list;
    isLoaded.value = true;
  } catch {
    if (mine === latest) hasFailed.value = true;
  }
};

// Whether the list holds a page of that path.
const has = (path) => pages.value.some((page) => page.path === path);

// A reload that failed, or was overtaken by a newer one, resolves with the list still lacking the page just written.
const put = (page, from = '') => {
  if (has(page.path)) return;
  const others = pages.value.filter((other) => other.path !== from);
  pages.value = [...others, page].sort((a, b) => (a.path < b.path ? -1 : 1));
};

// The pages whose paths are always in lower case, however their files are spelled.
const RESERVED = ['home', 'sidebar', 'footer'];

// A folder's address opens its README, and the wiki's own address opens the home page. A link to Home.md opens it too.
const resolve = (address) => {
  const lower = address.toLowerCase();
  const candidates = address ? [address, `${address}/README`] : ['home', 'README'];
  if (RESERVED.includes(lower)) candidates.push(lower);
  return candidates.find(has) ?? '';
};

// A folder's README takes the folder's address, unless a page of that name would answer it. Before the list has loaded
// nothing says whether one would, so the full path is kept, which opens the same page.
const routeFor = (path) => {
  const folder = path.endsWith('/README') ? path.slice(0, -'/README'.length) : '';
  const shown = folder && isLoaded.value && !has(folder) ? folder : path;
  return `/wiki/${shown.split('/').map(encodeURIComponent).join('/')}`;
};

// The watchers are shared by every caller, so they run once, in a scope no component owns.
/** @type {import('vue').EffectScope | undefined} */
let scope;

/** Creates the watchers on the shared state, once, inside the detached scope. */
const wire = () => {
  const { lastPage, reloaded } = useLiveUpdates();
  // Events come in bursts, so the list is fetched once the burst settles.
  const later = useDebounce(load, 150);
  watch(lastPage, () => {
    if (isWanted) later();
  });
  watch(reloaded, () => {
    if (isWanted) load();
  });
};

/**
 * The wiki's list of pages, shared by every caller, and the addresses of its pages. Once loaded, the list loads again
 * when a page changes on disk and after a gap in the live events.
 *
 * @returns {{
 *   pages: import('vue').Ref<import('@/api/wiki.js').WikiPage[]>,
 *   state: import('vue').ComputedRef<'loading' | 'error' | 'empty' | 'ready'>,
 *   load: () => Promise<void>,
 *   put: (page: import('@/api/wiki.js').WikiPage, from?: string) => void,
 *   resolve: (address: string) => string,
 *   routeFor: (path: string) => string,
 * }} The pages, whether the list is loading, failed to load, is empty or is ready, the function that fetches it, the
 *   function that adds a page the list lacks, in place of the one at `from`, the function that returns the path of the
 *   page an address under /wiki opens (empty when there is none), and the function that returns the address of a page.
 */
export const useWikiPages = () => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }
  return { pages, state, load, put, resolve, routeFor };
};
