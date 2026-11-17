import { effectScope, reactive, watch } from 'vue';
import { useMeta } from '@/composables/useMeta.js';
import { PREFERENCES } from '@/preferences.js';

const SECTIONS = ['links', 'tickets', 'documents', 'comments'];

// The viewer's explicit choices, { [section]: true when collapsed }, kept in this browser per project folder. A section
// with no choice is expanded.
const choices = reactive({});

const readAll = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(PREFERENCES.drawerCollapsed) ?? 'null');
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
};

const { meta } = useMeta();
let restored = false;

// Writes this folder's entry.
const save = () => {
  const dir = meta.value?.dir;
  if (!restored || !dir) return;
  try {
    localStorage.setItem(PREFERENCES.drawerCollapsed, JSON.stringify({ ...readAll(), [dir]: { ...choices } }));
  } catch {
    // storage may be full or blocked; the choices are just not remembered
  }
};

// The watchers are shared by every caller, so they run once, in a scope no component owns.
/** @type {import('vue').EffectScope | undefined} */
let scope;

/** Creates the watchers on the shared state, once, inside the detached scope. */
const wire = () => {
  // Restores this folder's choices once the folder is known. A section the drawer does not have and a value that is
  // not a boolean are dropped, and a section the viewer already chose keeps that choice.
  watch(
    () => meta.value?.dir,
    (dir) => {
      if (restored || !dir) return;
      restored = true;
      const saved = readAll()[dir];
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
        for (const section of SECTIONS) {
          if (typeof saved[section] === 'boolean' && !(section in choices)) choices[section] = saved[section];
        }
      }
      save();
    },
    { immediate: true },
  );

  watch(choices, save, { deep: true });
};

/**
 * Which ticket drawer sections the viewer has collapsed, kept in this browser per project folder. The state is shared,
 * so a section stays collapsed as the drawer shows another ticket.
 *
 * @returns {{
 *   isCollapsed: (section: string) => boolean,
 *   toggle: (section: string) => void,
 *   expand: (section: string) => void,
 * }} Whether a section is collapsed, a switch for it, and a function that expands it when it is collapsed.
 */
export const useDrawerCollapse = () => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }
  const isCollapsed = (section) => choices[section] ?? false;
  const toggle = (section) => {
    choices[section] = !isCollapsed(section);
  };
  const expand = (section) => {
    if (isCollapsed(section)) choices[section] = false;
  };
  return { isCollapsed, toggle, expand };
};
