import { computed, ref, watch } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useDebounce } from '@/composables/useDebounce.js';
import { useFormat } from '@/composables/useFormat.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlatform } from '@/composables/usePlatform.js';
import { useShortcutTable } from '@/composables/useShortcutTable.js';
import { useSprintsSetting } from '@/composables/useSprintsSetting.js';
import { useTextMatches } from '@/composables/useTextMatches.js';

// How long typing pauses before the number of matches is announced.
const ANNOUNCE_DELAY = 500;

const { isMac } = usePlatform();

// What a key is also called, besides what its keycap shows.
const KEY_NAMES = {
  Mod: isMac ? '⌘ cmd command' : 'ctrl control',
  Esc: 'esc escape',
  '←': '← left arrow',
  '↑': '↑ up arrow',
  '↓': '↓ down arrow',
  '→': '→ right arrow',
};

// The words drawn between keycaps. Each counts only when typed in full, so "g t" misses "G then P", and is never marked.
const JOINING_WORDS = ['then', 'to', 'or'];

/** The words of a search for keys, so "ctrl+p" and "ctrl p" find the same row. */
const wordsOf = (term) =>
  term
    .toLowerCase()
    .split(/[\s+]+/)
    .filter(Boolean);

/** The keycaps of a row the words name, or none unless every word names a part of the shortcut. */
const namedKeys = (keys, words) => {
  const names = keys.map((key) => (KEY_NAMES[key] ?? key).toLowerCase().split(' '));
  const isNamed = (at, word) =>
    JOINING_WORDS.includes(keys[at]) ? keys[at] === word : names[at].some((name) => name.startsWith(word));
  if (!words.length || !words.every((word) => keys.some((_, at) => isNamed(at, word)))) return [];
  return keys.filter((key, at) => !JOINING_WORDS.includes(key) && words.some((word) => isNamed(at, word)));
};

/**
 * Provides the rows of the Keyboard shortcuts list and its search. A row stays while its label holds the search text or
 * its keys are named by it, and a group with no row left is dropped. A screen reader hears how many rows match once
 * typing pauses.
 *
 * @returns {{
 *   query: import('vue').Ref<string>,
 *   term: import('vue').ComputedRef<string>,
 *   groups: import('vue').ComputedRef<Array<{ scope: string, title: string, rows: Array<{ label: string, parts: Array<{ text: string, mark?: boolean }>, keys: string[], marked: string[] }> }>>,
 * }} The text of the search field, that text trimmed, and the groups to list, each row with its label split around the
 *   matches and the keys that match.
 */
export const useShortcutsList = () => {
  const { announce } = useAnnounce();
  const { count } = useFormat();
  const { canWrite } = useMeta();
  const { visibleGroups } = useShortcutTable();
  const { isUsingSprints } = useSprintsSetting();
  const { parts } = useTextMatches();

  const query = ref('');
  const term = computed(() => query.value.trim());

  const groups = computed(() => {
    const words = wordsOf(term.value);
    return visibleGroups(canWrite.value, isUsingSprints.value)
      .map(({ scope, title, rows }) => ({
        scope,
        title,
        rows: rows
          .map(({ label, keys }) => ({ label, keys, parts: parts(label, term.value), marked: namedKeys(keys, words) }))
          .filter((row) => !term.value || row.marked.length || row.parts.some((part) => part.mark)),
      }))
      .filter((group) => group.rows.length);
  });

  const announceMatches = useDebounce(() => {
    if (!term.value) return;
    const matches = groups.value.reduce((sum, group) => sum + group.rows.length, 0);
    if (matches === 0) announce(`No shortcut matches “${term.value}”.`);
    else announce(`${count(matches, 'shortcut')} ${matches === 1 ? 'matches' : 'match'}`);
  }, ANNOUNCE_DELAY);
  watch(term, announceMatches);

  return { query, term, groups };
};
