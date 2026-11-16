import { computed, effectScope, ref, watch } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useMeta } from '@/composables/useMeta.js';
import { PREFERENCES } from '@/preferences.js';

// The viewer's choice for the Done heading is kept in this browser per project folder.
const doneChoice = ref(false);

const { ordered, isResolved, isHidden } = useBoard();
const { meta } = useMeta();
let restored = false;

const visible = computed(() => ordered.value.filter((t) => t.type === 'epic' && !isHidden(t.column)));
const open = computed(() => visible.value.filter((t) => !isResolved(t.column)));
const done = computed(() => visible.value.filter((t) => isResolved(t.column)));
const epics = computed(() => [...open.value, ...done.value]);
const doneShown = computed(() => doneChoice.value);
const visibleCodes = computed(() => [...open.value, ...(doneShown.value ? done.value : [])].map((t) => t.code));
const none = computed(() => epics.value.length === 0);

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
};

const toggleDone = () => {
  doneChoice.value = !doneChoice.value;
};

/**
 * The Epics card of the Planning page: the project's epics in planning order, and whether the Done heading is open
 * (kept in this browser per project folder).
 *
 * @returns {{
 *   open: import('vue').ComputedRef<object[]>,
 *   done: import('vue').ComputedRef<object[]>,
 *   epics: import('vue').ComputedRef<object[]>,
 *   visibleCodes: import('vue').ComputedRef<string[]>,
 *   none: import('vue').ComputedRef<boolean>,
 *   doneShown: import('vue').ComputedRef<boolean>,
 *   toggleDone: () => void,
 * }} The open epics, the done epics, both in the Epic menu's order, every epic, the codes of the epics the card shows,
 *   whether the project has no epic, whether the Done heading is open and its switch.
 */
export const usePlanningEpics = () => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }
  return { open, done, epics, visibleCodes, none, doneShown, toggleDone };
};
