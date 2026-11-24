import { computed, effectScope, ref, watch } from 'vue';
import { PREFERENCES } from '@/preferences.js';
import { useSprints } from './useSprints.js';
import { useSprintsSetting } from './useSprintsSetting.js';

// Which done tickets the board's resolved lanes show: those resolved since the active sprint began, or within the last
// DAYS days. The choice is kept in this browser. It is ignored while the project uses no sprints and kept for when
// they come back.

const SETTINGS = ['sprint', 'days'];
const DAY = 86400000;

/** The number of days the days window reaches back. */
const DAYS = 14;

const { active } = useSprints();
const { isUsingSprints } = useSprintsSetting();

/**
 * Reads the saved choice. Storage that throws or holds an unknown value gives `sprint`.
 *
 * @returns {'sprint' | 'days'} The saved choice.
 */
const restore = () => {
  try {
    const saved = localStorage.getItem(PREFERENCES.done);
    return SETTINGS.includes(saved) ? /** @type {'sprint' | 'days'} */ (saved) : 'sprint';
  } catch {
    return 'sprint';
  }
};

/** @type {import('vue').Ref<'sprint' | 'days'>} */
const setting = ref(restore());

/** @type {import('vue').Ref<boolean>} */
const isShowingAll = ref(false);

// The watchers are shared by every caller, so they run once, in a scope no component owns.
/** @type {import('vue').EffectScope | undefined} */
let scope;

/** Creates the watchers on the shared state, once, inside the detached scope. */
const wire = () => {
  watch(setting, (value) => {
    try {
      localStorage.setItem(PREFERENCES.done, value);
    } catch {
      // storage may be full or blocked; the choice just is not remembered
    }
  });
};

/** @type {import('vue').ComputedRef<'sprint' | 'days'>} */
const source = computed(() =>
  isUsingSprints.value && setting.value === 'sprint' && active.value?.start ? 'sprint' : 'days',
);

/**
 * The start of the window: local midnight of the active sprint's first day, or DAYS before now.
 *
 * @param {number} now - The current time in milliseconds.
 * @returns {number} The earliest resolved time the window shows, in milliseconds.
 */
const windowStart = (now) => {
  if (source.value === 'sprint') {
    const [year, month, day] = active.value.start.split('-').map(Number);
    return new Date(year, month - 1, day).getTime();
  }
  return now - DAYS * DAY;
};

/**
 * Whether a ticket was resolved at or after the start of the window.
 *
 * @param {{ resolved?: string }} ticket - The ticket to test.
 * @param {number} start - The start of the window in milliseconds.
 * @returns {boolean} False when the ticket has no readable resolved time. A bare date counts from local midnight.
 */
const isRecent = (ticket, start) => {
  const value = ticket.resolved ?? '';
  const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const at = day ? new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3])).getTime() : Date.parse(value);
  return !Number.isNaN(at) && at >= start;
};

/**
 * The Done column's window and whether the board lifts it.
 *
 * @returns {{
 *   setting: import('vue').Ref<'sprint' | 'days'>,
 *   isShowingAll: import('vue').Ref<boolean>,
 *   DAYS: number,
 *   source: import('vue').ComputedRef<'sprint' | 'days'>,
 *   windowStart: (now: number) => number,
 *   isRecent: (ticket: { resolved?: string }, start: number) => boolean,
 * }} The saved choice, the show all flag, the day count, the window in use, and the two window calls.
 */
export const useDoneWindow = () => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }
  return { setting, isShowingAll, DAYS, source, windowStart, isRecent };
};
