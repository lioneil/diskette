import { effectScope, reactive, watch } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useFolderStorage } from '@/composables/useFolderStorage.js';
import { useMeta } from '@/composables/useMeta.js';
import { PREFERENCES } from '@/preferences.js';

// The sorts the board and each of its lanes offer. They are listed here because useBoardView reads them from this
// composable, which therefore cannot read anything from useBoardView.
const SORT_FIELDS = ['manual', 'priority', 'code', 'updated'];

// The sort picked for each lane, by column name: a sort field, or 'board' for one that follows the board's sort. They
// are kept in this browser, per project folder.
/** @type {Map<string, string>} */
const laneSorts = reactive(new Map());

const { columns, isResolved } = useBoard();
const { meta } = useMeta();
const { readFolder, saveFolder } = useFolderStorage(PREFERENCES.laneSorts);
let isRestored = false;

/** Saves the picked sorts of the lanes the project still has. */
const saveLaneSorts = () => {
  if (!isRestored) return;
  const picked = columns.value.filter((c) => laneSorts.has(c.name)).map((c) => [c.name, laneSorts.get(c.name)]);
  saveFolder(meta.value?.dir, Object.fromEntries(picked));
};

/** Takes the sorts saved for this folder, and forgets those of lanes that no longer exist. */
const restoreLaneSorts = (dir, cols) => {
  const saved = readFolder(dir);
  for (const c of cols) {
    const pick = saved?.[c.name];
    if (typeof pick === 'string') laneSorts.set(c.name, pick);
  }
  saveLaneSorts();
};

// The watchers are shared by every caller, so they run once, in a scope no component owns.
/** @type {import('vue').EffectScope | undefined} */
let scope;

/** Creates the watchers on the shared state, once, inside the detached scope. */
const wire = () => {
  // Restores this folder's picks once the folder and its columns are known. A lane whose saved value is unreadable
  // keeps its default sort.
  watch(
    [() => meta.value?.dir, columns],
    ([dir, cols]) => {
      if (isRestored || !dir || !cols.length) return;
      isRestored = true;
      restoreLaneSorts(dir, cols);
    },
    { immediate: true },
  );

  watch(laneSorts, saveLaneSorts, { deep: true });
};

/** Gives the lane's own sort, its default included, or null while the lane follows the board's sort. */
const laneSort = (name) => {
  const pick = laneSorts.get(name);
  if (pick === 'board') return null;
  if (SORT_FIELDS.includes(pick)) return pick;
  // A resolved lane lists the newest finished first until a sort is picked for it.
  return isResolved(name) ? 'resolved' : null;
};

/** Picks a lane's sort: a sort the lane offers, or 'board' to follow the board's sort. */
const setLaneSort = (name, field) => {
  laneSorts.set(name, field);
};

/**
 * The sort picked for each board lane on its own, kept in this browser per project folder.
 *
 * @returns {{
 *   laneSort: (name: string) => string | null,
 *   setLaneSort: (name: string, field: string) => void,
 *   SORT_FIELDS: string[],
 * }} The function that gives a lane's own sort (null while it follows the board's; a resolved lane with no pick gives
 *   'resolved', the newest resolved first), the one that picks a sort field for a lane, or 'board' to follow the
 *   board's, and the sort fields the board and its lanes offer.
 */
export const useLaneSorts = () => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }
  return { laneSort, setLaneSort, SORT_FIELDS };
};
