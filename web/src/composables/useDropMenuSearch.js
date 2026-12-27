import { computed, onScopeDispose, ref, watch } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';

// How long typing in the search field pauses before the number of matches is announced.
const ANNOUNCE_DELAY = 500;

/**
 * Drops the separators that come first, last or directly after another.
 *
 * @param {import('@/composables/useDropMenu.js').MenuItem[]} list - The items to tidy.
 * @returns {import('@/composables/useDropMenu.js').MenuItem[]} The items with no separator first, last or doubled.
 */
const tidy = (list) => {
  const out = [];
  for (const it of list) {
    if (it.separator && (!out.length || out[out.length - 1].separator)) continue;
    out.push(it);
  }
  if (out[out.length - 1]?.separator) out.pop();
  return out;
};

/**
 * Provides the search of a drop menu: the text typed in its search field, the list narrowed by it, the Select all row
 * of a checkbox menu and the announcement of the number of matches.
 *
 * With `props.searchable`, a plain item stays while its label holds the query, ignoring case and the spaces around it,
 * and a pinned item always stays. A heading stays while an item under it does, and no separator is left first, last or
 * doubled. A menu of checkbox items that is searchable or has `props.selectAll` lists a Select all row first, then the
 * pinned rows, then a separator.
 * The row ticks every plain item the query leaves listed (never a pinned, disabled or submenu item), reads Deselect all
 * once every one is ticked, is mixed while only some are, and names the number of matches under a query. A radio menu,
 * a menu with nothing to tick and an open submenu list none. A match is an item whose label holds the query, a pinned
 * row included; a heading, a separator and a back row never are. Once typing pauses for 500 ms while the menu is open,
 * the number of matches, the same one the Select all row names, is announced.
 *
 * @param {{ items?: import('@/composables/useDropMenu.js').MenuItem[], itemTitle: string, itemValue: string, role?: string, searchable?: boolean, selectAll?: boolean }} props - The menu's props: its items, the keys of an item that hold its text and its identity, the role of its items and
 *   whether its list narrows by a typed query.
 * @param {import('vue').ComputedRef<import('@/composables/useDropMenu.js').MenuItem[]>} listed - What the main panel
 *   lists before narrowing.
 * @param {import('vue').Ref<number>} sub - The index of the item whose submenu is open, or -1.
 * @param {import('vue').Ref<boolean>} isOpen - Whether the menu is open, which the announcement waits for.
 * @param {(keys: string[], checked: boolean) => void} [onPickAll] - Called with the keys of every target of the Select
 *   all row and whether to tick them, when that row is picked.
 * @returns {{
 *   query: import('vue').Ref<string>,
 *   hasQuery: import('vue').ComputedRef<boolean>,
 *   view: import('vue').ComputedRef<import('@/composables/useDropMenu.js').MenuItem[]>,
 *   hasNoMatches: import('vue').ComputedRef<boolean>,
 *   pickAll: () => void,
 *   cancelAnnounce: () => void,
 * }} The text typed in the search field, whether it holds any text besides spaces, what the main panel lists (the
 *   narrowed items, with a Select all row first when the menu has one), whether the text matches no item, the function
 *   that ticks every target, or clears them when every one is ticked, of the Select all row, and the function that cancels a pending announcement.
 */
export const useDropMenuSearch = (props, listed, sub, isOpen, onPickAll = () => {}) => {
  const { announce } = useAnnounce();
  // The text typed in the search field.
  const query = ref('');
  // The query trimmed and lower-cased.
  const needle = computed(() => query.value.trim().toLowerCase());
  const hasQuery = computed(() => !!needle.value);
  // Whether an item's label holds the query.
  const holds = (it) =>
    String(it[props.itemTitle] ?? '')
      .toLowerCase()
      .includes(needle.value);
  // The listed items narrowed by the query when the menu is searchable.
  const narrowed = computed(() => {
    if (!props.searchable || !needle.value) return listed.value;
    // A plain item stays when its label holds the query or it is pinned; a heading stays when a row kept before the
    // next heading follows it.
    const kept = [];
    let heading = null;
    for (const it of listed.value) {
      if (it.heading) {
        heading = it;
      } else if (it.separator) {
        kept.push(it);
      } else if (it.pinned || holds(it)) {
        if (heading) kept.push(heading);
        heading = null;
        kept.push(it);
      }
    }
    return tidy(kept);
  });
  // The items the Select all row ticks: the plain ones the narrowed list holds, with no pinned, disabled or submenu item.
  const targets = computed(() =>
    narrowed.value.filter(
      (it) => !it.separator && !it.heading && !it.back && !it.pinned && !it.disabled && !it.submenu,
    ),
  );
  const isAllTicked = computed(() => targets.value.length > 0 && targets.value.every((it) => it.checked === true));
  // How many rows match the query, which the Select all note, the announcement and the No matches row all go by: every
  // listed row whose label holds the query. A pinned row kept only for being pinned, a heading, a separator and a back
  // row are not matches.
  const matchCount = computed(
    () => narrowed.value.filter((it) => !it.separator && !it.heading && !it.back && holds(it)).length,
  );
  // What the main panel lists: the narrowed list, with a Select all row and a separator first when the menu is a
  // checkbox menu with something to tick that is searchable or asks for the row. The pinned rows come right under the Select all row.
  const view = computed(() => {
    const hasBulkRow = (props.searchable || props.selectAll) && props.role === 'menuitemcheckbox';
    if (!hasBulkRow || sub.value >= 0 || !targets.value.length) {
      return narrowed.value;
    }
    const ticked = targets.value.filter((it) => it.checked === true).length;
    /** @type {import('@/composables/useDropMenu.js').MenuItem} */
    const bulk = {
      [props.itemValue]: 'select-all',
      [props.itemTitle]: isAllTicked.value ? 'Deselect all' : 'Select all',
      bulk: true,
      role: 'menuitemcheckbox',
      checked: isAllTicked.value || (ticked > 0 ? 'mixed' : false),
    };
    if (needle.value) bulk.note = matchCount.value === 1 ? '1 match' : `${matchCount.value} matches`;
    const pinned = narrowed.value.filter((it) => it.pinned);
    const rest = tidy(narrowed.value.filter((it) => !it.pinned));
    return [bulk, ...pinned, { separator: true }, ...rest];
  });
  // Whether the query matches no row.
  const hasNoMatches = computed(
    () => !!props.searchable && !!needle.value && props.items.length > 0 && matchCount.value === 0,
  );

  // The pending timer that announces the number of matches.
  let announceTimer = null;

  // Tells a screen reader how many items match the query.
  const announceMatches = () => {
    const n = matchCount.value;
    if (n === 0) announce('No matches');
    else if (n === 1) announce('1 match');
    else announce(`${n} matches`);
  };

  // Cancels the pending announcement, if any.
  const cancelAnnounce = () => {
    clearTimeout(announceTimer);
    announceTimer = null;
  };

  watch(query, () => {
    cancelAnnounce();
    if (needle.value && isOpen.value) announceTimer = setTimeout(announceMatches, ANNOUNCE_DELAY);
  });

  // Ticks every target of the Select all row, or clears them when every one is ticked already.
  const pickAll = () => {
    onPickAll(
      targets.value.map((t) => t[props.itemValue]),
      !isAllTicked.value,
    );
  };

  onScopeDispose(cancelAnnounce);

  return { query, hasQuery, view, hasNoMatches, pickAll, cancelAnnounce };
};
