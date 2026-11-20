import { computed, effectScope, ref, watch } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningEpicsSheetState } from '@/composables/usePlanningEpicsSheetState.js';
import { useTicketMatch } from '@/composables/useTicketMatch.js';
import { PREFERENCES } from '@/preferences.js';

// The viewer's choice for the Done heading is kept in this browser per project folder.
const doneChoice = ref(false);
// The text the card is searched by. It is kept until the page reloads, so the side card opens with the search the
// viewer left, and it is emptied whenever the Epics sheet closes.
const query = ref('');

const { ordered, isResolved, isHidden } = useBoard();
const { meta } = useMeta();
const { sheetOpen } = usePlanningEpicsSheetState();
const { matchesText } = useTicketMatch();
let restored = false;

const visible = computed(() => ordered.value.filter((t) => t.type === 'epic' && !isHidden(t.column)));
const matching = computed(() => {
  const text = query.value.trim().toLowerCase();
  return visible.value.filter((t) => matchesText(t, text));
});
const open = computed(() => matching.value.filter((t) => !isResolved(t.column)));
const done = computed(() => matching.value.filter((t) => isResolved(t.column)));
const epics = computed(() => [
  ...visible.value.filter((t) => !isResolved(t.column)),
  ...visible.value.filter((t) => isResolved(t.column)),
]);
const doneShown = computed(() => doneChoice.value);
const visibleCodes = computed(() => [...open.value, ...(doneShown.value ? done.value : [])].map((t) => t.code));
const none = computed(() => epics.value.length === 0);
const hasNoMatch = computed(() => !none.value && open.value.length + done.value.length === 0);

const readAll = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(PREFERENCES.planningEpics) ?? 'null');
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
};

// Writes this folder's entry: only the Done choice, so a value an older version saved for it is dropped.
const save = () => {
  const dir = meta.value?.dir;
  if (!restored || !dir) return;
  try {
    localStorage.setItem(
      PREFERENCES.planningEpics,
      JSON.stringify({ ...readAll(), [dir]: { done: doneChoice.value } }),
    );
  } catch {
    // storage may be full or blocked; the choice is just not remembered
  }
};

// The watchers are shared by every caller, so they run once, in a scope no component owns.
/** @type {import('vue').EffectScope | undefined} */
let scope;

/** Creates the watchers on the shared state, once, inside the detached scope. */
const wire = () => {
  // Restores this folder's choice once the folder and the tickets are known.
  watch(
    [() => meta.value?.dir, () => ordered.value.length > 0],
    ([dir, ready]) => {
      if (restored || !dir || !ready) return;
      restored = true;
      const saved = readAll()[dir];
      if (saved && typeof saved === 'object' && typeof saved.done === 'boolean') doneChoice.value = saved.done;
      save();
    },
    { immediate: true },
  );

  watch(doneChoice, save);

  // The sheet's closing empties the search, even when the page goes away with the sheet open.
  watch(sheetOpen, (now) => {
    if (!now) query.value = '';
  });
};

const toggleDone = () => {
  doneChoice.value = !doneChoice.value;
};

/**
 * The Epics card of the Planning page: the project's epics in planning order, narrowed by a search query, and whether
 * the Done heading is open (kept in this browser per project folder).
 *
 * @returns {{
 *   open: import('vue').ComputedRef<object[]>,
 *   done: import('vue').ComputedRef<object[]>,
 *   epics: import('vue').ComputedRef<object[]>,
 *   visibleCodes: import('vue').ComputedRef<string[]>,
 *   none: import('vue').ComputedRef<boolean>,
 *   hasNoMatch: import('vue').ComputedRef<boolean>,
 *   query: import('vue').Ref<string>,
 *   doneShown: import('vue').ComputedRef<boolean>,
 *   toggleDone: () => void,
 * }} The open epics and the done epics that match the query, both in the Epic menu's order, every epic, the codes of
 *   the epics the card shows, whether the project has no epic, whether epics exist and none matches, the search text,
 *   whether the Done heading is open and its switch.
 */
export const usePlanningEpics = () => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }
  return { open, done, epics, visibleCodes, none, hasNoMatch, query, doneShown, toggleDone };
};
