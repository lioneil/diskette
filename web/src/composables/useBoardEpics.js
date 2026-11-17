import { effectScope, ref, watch } from 'vue';
import { PREFERENCES } from '@/preferences.js';

// Whether the board's lanes show epic cards. Epics stay off the board by default; the choice is kept in this browser.

/**
 * Reads the saved choice. Only the exact string `true` reads on; storage that throws or holds anything else reads off.
 *
 * @returns {boolean} The saved choice.
 */
const restore = () => {
  try {
    return localStorage.getItem(PREFERENCES.boardEpics) === 'true';
  } catch {
    return false;
  }
};

/** @type {import('vue').Ref<boolean>} */
const isShowingEpics = ref(restore());

// The watcher is shared by every caller, so it runs once, in a detached scope that no component's unmount stops.
/** @type {import('vue').EffectScope | undefined} */
let scope;

/** Creates the watcher on the shared state, once, inside the detached scope. */
const wire = () => {
  watch(isShowingEpics, (value) => {
    try {
      localStorage.setItem(PREFERENCES.boardEpics, String(value));
    } catch {
      // storage may be full or blocked; the choice just is not remembered
    }
  });
};

/**
 * Whether a ticket belongs in the board's lanes.
 *
 * @param {{ type?: string }} ticket - The ticket to test.
 * @returns {boolean} False for an epic while epics are hidden, true for every other ticket.
 */
const isOnBoard = (ticket) => isShowingEpics.value || ticket.type !== 'epic';

/**
 * Whether the board shows epics and the test that applies the choice.
 *
 * @returns {{
 *   isShowingEpics: import('vue').Ref<boolean>,
 *   isOnBoard: (ticket: { type?: string }) => boolean,
 * }} The saved choice, and the call that tells whether a ticket belongs in the lanes.
 */
export const useBoardEpics = () => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }
  return { isShowingEpics, isOnBoard };
};
