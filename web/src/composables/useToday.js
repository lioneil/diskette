import { effectScope, onScopeDispose, ref } from 'vue';

const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');

// The calendar day of a moment in the viewer's zone, written as a due date is.
const dayOf = (/** @type {Date} */ date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const today = ref(dayOf(new Date()));

// The timer and the listener are shared by every caller, so they are set up once, in a scope no component owns.
/** @type {import('vue').EffectScope | undefined} */
let scope;

/** Keeps today current: a timer runs at the next midnight, and a page that is shown again reads the day again. */
const wire = () => {
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;
  // Midnight comes from the calendar, so a day of 23 or 25 hours ends on time.
  const check = () => {
    clearTimeout(timer);
    const now = new Date();
    today.value = dayOf(now);
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    timer = setTimeout(check, midnight.getTime() - now.getTime());
  };
  check();
  // A computer that slept may run the timer late. Unit tests without a page have no document.
  globalThis.document?.addEventListener('visibilitychange', check);
  onScopeDispose(() => {
    clearTimeout(timer);
    globalThis.document?.removeEventListener('visibilitychange', check);
  });
};

/**
 * Provides the viewer's calendar day, which changes at midnight while the board stays open.
 *
 * @returns {{ today: import('vue').Ref<string> }} Today as YYYY-MM-DD in the viewer's zone.
 */
export const useToday = () => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }
  return { today };
};
