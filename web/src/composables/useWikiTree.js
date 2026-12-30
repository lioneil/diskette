import { computed, effectScope, reactive, ref, watch } from 'vue';
import { useFolderStorage } from '@/composables/useFolderStorage.js';
import { useMeta } from '@/composables/useMeta.js';
import { useWikiPages } from '@/composables/useWikiPages.js';
import { PREFERENCES } from '@/preferences.js';

// The pages that frame other pages, which the tree does not list.
const UNLISTED = new Set(['sidebar', 'footer']);

// The folders the viewer collapsed, kept in this browser per project folder. A Set, since a folder can take any name,
// `constructor` and `__proto__` included.
const collapsed = reactive(new Set());
// The folders opened to show the open page. They are not choices, so they are never saved.
const revealed = reactive(new Set());
const current = ref('');
const focused = ref('');

/** Whether a folder is expanded: a collapsed choice holds until a page inside the folder opens. */
const isExpanded = (dir) => revealed.has(dir) || !collapsed.has(dir);

/** Titles a folder that has no README: `release-notes` reads Release Notes. The folder itself keeps its name. */
const folderTitle = (folder) =>
  folder
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ') || folder;

/** Arranges the pages into folders, where a folder's README is the folder itself. */
const buildTree = (pages) => {
  const root = { folders: new Map(), pages: [] };
  for (const { path, title } of pages) {
    if (UNLISTED.has(path)) continue;
    const parts = path.split('/');
    const file = parts.pop();
    let node = root;
    for (const [at, part] of parts.entries()) {
      if (!node.folders.has(part)) {
        const dir = parts.slice(0, at + 1).join('/');
        node.folders.set(part, { dir, name: folderTitle(part), path: '', folders: new Map(), pages: [] });
      }
      node = node.folders.get(part);
    }
    if (file === 'README' && parts.length) Object.assign(node, { path, name: title });
    else node.pages.push({ path, name: title });
  }
  return root;
};

/** Lists the rows that show under a folder, in order: its folders, then its pages, each by name. */
const toRows = (node, level, parent) => {
  const byName = (a, b) => a.name.localeCompare(b.name);
  const items = [...[...node.folders.values()].sort(byName), ...[...node.pages].sort(byName)];
  return items.flatMap((item, at) => {
    const isFolder = 'dir' in item;
    // The slash keeps a folder apart from a page of the same name.
    const key = isFolder ? `${item.dir}/` : item.path;
    const isOpen = isFolder && isExpanded(item.dir);
    const row = {
      key,
      parent,
      name: item.name,
      level,
      isFolder,
      isExpanded: isOpen,
      path: item.path,
      setsize: items.length,
      posinset: at + 1,
    };
    return isOpen ? [row, ...toRows(item, level + 1, key)] : [row];
  });
};

// The state and its watchers are shared by every caller, so they are made once, in a scope no component owns.
/** @type {import('vue').EffectScope | undefined} */
let scope;
let rows;
let tabKey;

/** Creates the derived rows and the watchers on the saved choices, once, inside the detached scope. */
const wire = () => {
  const { pages } = useWikiPages();
  const { meta } = useMeta();
  const { readFolder, saveFolder } = useFolderStorage(PREFERENCES.wikiCollapsed);
  const tree = computed(() => buildTree(pages.value));
  rows = computed(() => toRows(tree.value, 1, ''));
  // The tree's one Tab stop: the row last focused, else the open page's, else the first. A row that is gone or hidden
  // passes it on.
  tabKey = computed(() => {
    const row =
      rows.value.find((r) => r.key === focused.value) ??
      rows.value.find((r) => r.path && r.path === current.value) ??
      rows.value[0];
    return row?.key ?? '';
  });

  let isRestored = false;
  const save = () => {
    if (isRestored) saveFolder(meta.value?.dir, Object.fromEntries([...collapsed].map((folder) => [folder, true])));
  };
  watch(
    () => meta.value?.dir,
    (dir) => {
      if (isRestored || !dir) return;
      isRestored = true;
      for (const [folder, value] of Object.entries(readFolder(dir) ?? {})) {
        if (value === true) collapsed.add(folder);
      }
      save();
    },
    { immediate: true },
  );
  watch(collapsed, save, { deep: true });
};

/**
 * The tree of the wiki's pages: its visible rows, which folders are collapsed, and which row has the focus. The state
 * is shared, so the rail and the Pages sheet show the same tree.
 *
 * @returns {{
 *   current: import('vue').Ref<string>,
 *   focused: import('vue').Ref<string>,
 *   tabKey: import('vue').ComputedRef<string>,
 *   rows: import('vue').ComputedRef<Array<{
 *     key: string, parent: string, name: string, level: number, isFolder: boolean, isExpanded: boolean, path: string,
 *     setsize: number, posinset: number,
 *   }>>,
 *   childrenOf: (key: string) => Array<{
 *     key: string, parent: string, name: string, level: number, isFolder: boolean, isExpanded: boolean, path: string,
 *     setsize: number, posinset: number,
 *   }>,
 *   reveal: (path: string) => void,
 *   showPage: (path: string) => void,
 *   toggle: (row: { key: string, isExpanded: boolean }) => void,
 * }} The open page's path, the key of the row last focused, the key of the row that takes Tab, the visible rows in
 *   order, the visible rows under a row (the top level for an empty key), where the path of a folder with no README is
 *   empty, the function that expands the folders above a page, the function that marks a page as open and expands them,
 *   and the function that expands or collapses a folder's row.
 */
export const useWikiTree = () => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }

  const childrenOf = (key) => rows.value.filter((r) => r.parent === key);

  const reveal = (path) => {
    const parts = path.split('/');
    // A README's row is its folder, so only the folders above that one open.
    if (parts.pop() === 'README') parts.pop();
    for (const at of parts.keys()) revealed.add(parts.slice(0, at + 1).join('/'));
  };

  const showPage = (path) => {
    current.value = path;
    reveal(path);
  };

  const toggle = (row) => {
    const dir = row.key.slice(0, -1);
    if (row.isExpanded) {
      revealed.delete(dir);
      collapsed.add(dir);
    } else {
      collapsed.delete(dir);
    }
  };

  return { current, focused, tabKey, rows, childrenOf, reveal, showPage, toggle };
};
