import { effectScope, reactive, ref, watch } from 'vue';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { useSprints } from '@/composables/useSprints.js';
import { PREFERENCES } from '@/preferences.js';

// The viewer's explicit choices, { [group code]: true when collapsed }, kept in this browser per project folder. A group
// with no choice follows its default: a closed sprint is collapsed and every other group is expanded.
const choices = reactive({});

const readAll = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(PREFERENCES.planningCollapsed) ?? 'null');
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
};

const readClosed = () => {
  try {
    return localStorage.getItem(PREFERENCES.planningClosed) === 'true';
  } catch {
    return false;
  }
};

const closedOpen = ref(readClosed());
const { meta } = useMeta();
const { sprints, isLoaded } = useSprints();
const { backlog } = usePlanningGroups();
let restored = false;

const known = (code) => code === backlog.code || sprints.value.some((s) => s.code === code);

// Writes this folder's entry with only the groups the project still has.
const save = () => {
  const dir = meta.value?.dir;
  if (!restored || !dir) return;
  const kept = Object.fromEntries(Object.entries(choices).filter(([code]) => known(code)));
  try {
    localStorage.setItem(PREFERENCES.planningCollapsed, JSON.stringify({ ...readAll(), [dir]: kept }));
  } catch {
    // storage may be full or blocked; the choices are just not remembered
  }
};

// The watchers are shared by every caller, so they run once, in a scope no component owns.
/** @type {import('vue').EffectScope | undefined} */
let scope;

/** Creates the watchers on the shared state, once, inside the detached scope. */
const wire = () => {
  // Restores this folder's choices once the folder and the sprints are known. A sprint that no longer exists is dropped.
  watch(
    [() => meta.value?.dir, isLoaded],
    ([dir, ready]) => {
      if (restored || !dir || !ready) return;
      restored = true;
      const saved = readAll()[dir];
      if (saved && typeof saved === 'object') {
        for (const [code, collapsed] of Object.entries(saved)) {
          if (known(code) && typeof collapsed === 'boolean') choices[code] = collapsed;
        }
      }
      save();
    },
    { immediate: true },
  );

  watch(choices, save, { deep: true });

  watch(closedOpen, (open) => {
    try {
      localStorage.setItem(PREFERENCES.planningClosed, String(open));
    } catch {
      // storage may be full or blocked; the toggle is just not remembered
    }
  });
};

/**
 * Which Planning groups the viewer has collapsed, and whether the Closed sprints toggle is open, both kept in this
 * browser.
 *
 * @returns {{
 *   isCollapsed: (group: { code: string, state: string }) => boolean,
 *   toggle: (group: { code: string, state: string }) => void,
 *   closedOpen: import('vue').Ref<boolean>,
 *   toggleClosed: () => void,
 * }} Whether a group is collapsed, a switch for it, whether Closed sprints is open, and its switch.
 */
export const usePlanningCollapse = () => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }
  const isCollapsed = (group) => choices[group.code] ?? group.state === 'closed';
  const toggle = (group) => {
    choices[group.code] = !isCollapsed(group);
  };
  const toggleClosed = () => {
    closedOpen.value = !closedOpen.value;
  };
  return { isCollapsed, toggle, closedOpen, toggleClosed };
};
