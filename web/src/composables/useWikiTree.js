import { computed, effectScope, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useFolderStorage } from '@/composables/useFolderStorage.js';
import { useMeta } from '@/composables/useMeta.js';
import { useWikiPages } from '@/composables/useWikiPages.js';
import { useWikiPagesSheetState } from '@/composables/useWikiPagesSheetState.js';
import { PREFERENCES } from '@/preferences.js';

// The pages that frame other pages, which the tree does not list.
const UNLISTED = new Set(['sidebar', 'footer']);

// The viewer's own choices, { [folder]: true } for a collapsed one, kept in this browser per project folder.
const choices = reactive({});
// The folders opened to show the open page. They are not choices, so they are never saved.
const revealed = reactive(new Set());
const current = ref('');
const focused = ref('');

/** Whether a folder is expanded: a collapsed choice holds until a page inside the folder opens. */
const isExpanded = (dir) => revealed.has(dir) || !choices[dir];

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
        node.folders.set(part, { dir, name: part, path: '', folders: new Map(), pages: [] });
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
    if (isRestored) saveFolder(meta.value?.dir, { ...choices });
  };
  watch(
    () => meta.value?.dir,
    (dir) => {
      if (isRestored || !dir) return;
      isRestored = true;
      for (const [folder, value] of Object.entries(readFolder(dir) ?? {})) {
        if (value === true) choices[folder] = true;
      }
      save();
    },
    { immediate: true },
  );
  watch(choices, save, { deep: true });
};

/**
 * The tree of the wiki's pages: its visible rows, which folders are collapsed, and what a click and each key do. The
 * state is shared, so the rail and the Pages sheet show the same tree.
 *
 * @param {() => void} [onPick] - Called once a row's page has opened.
 * @param {() => void} [onEscape] - Called when Escape leaves the tree.
 * @returns {{
 *   current: import('vue').Ref<string>,
 *   tabKey: import('vue').ComputedRef<string>,
 *   childrenOf: (key: string) => Array<{
 *     key: string, parent: string, name: string, level: number, isFolder: boolean, isExpanded: boolean, path: string,
 *     setsize: number, posinset: number,
 *   }>,
 *   showPage: (path: string) => void,
 *   onClick: (e: MouseEvent) => void,
 *   onKeydown: (e: KeyboardEvent) => void,
 *   onFocusin: (e: FocusEvent) => void,
 * }} The open page's path, the key of the row that takes Tab, the visible rows under a row (the top level for an empty
 *   key), where the path of a folder with no README is empty, the function that marks a page as open and expands the
 *   folders above it, and the tree's click, key and focus handlers.
 */
export const useWikiTree = (onPick, onEscape) => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }
  const router = useRouter();
  const { routeFor } = useWikiPages();
  const { sheetOpen } = useWikiPagesSheetState();

  const childrenOf = (key) => rows.value.filter((r) => r.parent === key);

  const showPage = (path) => {
    current.value = path;
    const parts = path.split('/');
    // A README's row is its folder, so only the folders above that one open.
    if (parts.pop() === 'README') parts.pop();
    for (const at of parts.keys()) revealed.add(parts.slice(0, at + 1).join('/'));
  };

  const toggle = (row) => {
    const dir = row.key.slice(0, -1);
    if (row.isExpanded) {
      revealed.delete(dir);
      choices[dir] = true;
    } else {
      delete choices[dir];
    }
  };

  /** Does what a click on a row's name does: opens its page, or toggles a folder that has none. */
  const activate = async (row) => {
    if (!row.path) {
      toggle(row);
      return;
    }
    await router.push(routeFor(row.path));
    onPick?.();
  };

  const itemOf = (e) =>
    /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[role="treeitem"]'));
  const rowOf = (item) => rows.value.find((r) => r.key === item?.dataset.key);

  const onClick = (e) => {
    const row = rowOf(itemOf(e));
    if (!row) return;
    if (row.isFolder && e.target.closest('[data-chevron]')) toggle(row);
    else activate(row);
  };

  const onKeydown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const row = rowOf(itemOf(e));
    if (!row) return;
    // Under the sheet, Escape is the sheet's, which closes it.
    if (e.key === 'Escape') {
      if (sheetOpen.value) return;
      e.preventDefault();
      onEscape?.();
      return;
    }
    const tree = /** @type {HTMLElement} */ (e.currentTarget);
    const focus = (to) => {
      if (!to) return;
      /** @type {HTMLElement | null} */ (tree.querySelector(`[data-key="${CSS.escape(to.key)}"]`))?.focus();
    };
    const at = rows.value.indexOf(row);
    const keys = {
      ArrowUp: () => focus(rows.value[at - 1]),
      ArrowDown: () => focus(rows.value[at + 1]),
      Home: () => focus(rows.value[0]),
      End: () => focus(rows.value.at(-1)),
      ArrowRight: () => {
        if (!row.isFolder) return;
        if (!row.isExpanded) toggle(row);
        else if (rows.value[at + 1]?.parent === row.key) focus(rows.value[at + 1]);
      },
      ArrowLeft: () => {
        if (row.isExpanded) toggle(row);
        else focus(rows.value.find((r) => r.key === row.parent));
      },
      Enter: () => activate(row),
    };
    if (!keys[e.key]) return;
    e.preventDefault();
    keys[e.key]();
  };

  const onFocusin = (e) => {
    focused.value = itemOf(e)?.dataset.key ?? '';
  };

  return { current, tabKey, childrenOf, showPage, onClick, onKeydown, onFocusin };
};
