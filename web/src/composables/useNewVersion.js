import { computed, effectScope, onScopeDispose, ref } from 'vue';
import { useMeta } from '@/composables/useMeta.js';
import { PREFERENCES } from '@/preferences.js';

const KEY = PREFERENCES.newsSeen;
// How often a page sees whether a request for the newest release is due.
const CHECK_EVERY = 60_000;
// A request is due a check short of an hour after the last one, so a visible page asks at least once an hour.
const ASK_AFTER = 3_600_000 - CHECK_EVERY;

/**
 * Reads the version whose news was opened in this browser.
 *
 * @returns {string} The saved version, or an empty string when none can be read.
 */
const stored = () => {
  try {
    return localStorage.getItem(KEY) ?? '';
  } catch {
    return '';
  }
};

const { meta, loadMeta, canWrite } = useMeta();
const seen = ref(stored());

const version = computed(() => meta.value?.version ?? '');
// A viewer without write access cannot update the server, so there is no news for them.
const newerVersion = computed(() => (canWrite.value ? (meta.value?.newer_version ?? '') : ''));
const isUnread = computed(() => newerVersion.value !== '' && newerVersion.value !== seen.value);

/** Remembers the newer version as read, so only a later one counts as news. */
const markRead = () => {
  if (!newerVersion.value) return;
  seen.value = newerVersion.value;
  try {
    localStorage.setItem(KEY, seen.value);
  } catch {
    // Storage may be blocked, and then the news stays read until the page closes.
  }
};

// The timer and the listener are shared by every caller, so they are set up once, in a scope no component owns.
/** @type {import('vue').EffectScope | undefined} */
let scope;

/** Keeps a page that stays open up to date: it asks for the description again every hour while it is visible. */
const wire = () => {
  let askedAt = Date.now();
  // A hidden page asks nothing, and catches up as soon as it is shown.
  const askWhenDue = () => {
    if (globalThis.document?.visibilityState !== 'visible' || Date.now() - askedAt < ASK_AFTER) return;
    askedAt = Date.now();
    // A failed request keeps what was loaded before.
    loadMeta(true).catch(() => {});
  };
  const timer = setInterval(askWhenDue, CHECK_EVERY);
  // Unit tests without a page have no document.
  globalThis.document?.addEventListener('visibilitychange', askWhenDue);
  onScopeDispose(() => {
    clearInterval(timer);
    globalThis.document?.removeEventListener('visibilitychange', askWhenDue);
  });
};

/**
 * Provides the news of a newer release: its version, whether this browser has yet to open it, and the function that
 * marks it as read. The state is shared, and the version read is kept in this browser.
 *
 * @returns {{
 *   version: import('vue').ComputedRef<string>,
 *   newerVersion: import('vue').ComputedRef<string>,
 *   isUnread: import('vue').ComputedRef<boolean>,
 *   markRead: () => void,
 * }} The running version, the newer release's (empty when the server reports none, and for a viewer without write
 *   access), whether its news is unread, and the function that marks it as read.
 */
export const useNewVersion = () => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }
  return { version, newerVersion, isUnread, markRead };
};
