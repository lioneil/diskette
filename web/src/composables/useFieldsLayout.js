import { effectScope, ref, watch } from 'vue';
import { PREFERENCES } from '@/preferences.js';

// Where the ticket drawer shows a ticket's fields when it is wide: wrapped in the description, or in a side pane. The
// choice is shared by the drawer and the Settings modal, and kept in this browser.

const SETTINGS = ['wrap', 'pane'];

/**
 * Reads the saved choice. Storage that throws or holds an unknown value gives `wrap`.
 *
 * @returns {'wrap' | 'pane'} The saved choice.
 */
const restore = () => {
  try {
    const saved = localStorage.getItem(PREFERENCES.drawerFields);
    return SETTINGS.includes(saved) ? /** @type {'wrap' | 'pane'} */ (saved) : 'wrap';
  } catch {
    return 'wrap';
  }
};

/** @type {import('vue').Ref<'wrap' | 'pane'>} */
const setting = ref(restore());

// The watcher is shared by every caller, so it runs once, in a scope no component owns.
/** @type {import('vue').EffectScope | undefined} */
let scope;

/** Creates the watcher on the shared choice, once, inside the detached scope. */
const wire = () => {
  watch(setting, (value) => {
    try {
      localStorage.setItem(PREFERENCES.drawerFields, value);
    } catch {
      // storage may be full or blocked; the choice just is not remembered
    }
  });
};

/**
 * The shared choice of where the drawer shows a ticket's fields.
 *
 * @returns {{ setting: import('vue').Ref<'wrap' | 'pane'> }} The saved choice.
 */
export const useFieldsLayout = () => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }
  return { setting };
};
