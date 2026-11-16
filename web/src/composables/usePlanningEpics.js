import { computed, effectScope, onScopeDispose, ref, watch } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBoard } from '@/composables/useBoard.js';
import { useEpicProgress } from '@/composables/useEpicProgress.js';
import { useFormat } from '@/composables/useFormat.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { useTicketMatch } from '@/composables/useTicketMatch.js';
import { PREFERENCES } from '@/preferences.js';

// How long typing pauses before the number of matching epics is announced.
const ANNOUNCE_DELAY = 500;

// The Filter epics text is never saved. The expanded epics and the viewer's choice for the Done heading are kept in this
// browser per project folder.
const text = ref('');
/** @type {import('vue').Ref<string[]>} */
const expanded = ref([]);
const doneChoice = ref(false);

const { ordered, columns } = useBoard();
const { meta } = useMeta();
const { active, planned, closed } = usePlanningGroups();
const { progressOf } = useEpicProgress();
const { matchesText, parts } = useTicketMatch();
const { announce } = useAnnounce();
const { count } = useFormat();
let restored = false;

const query = computed(() => text.value.trim().toLowerCase());
const resolved = computed(() => new Set(columns.value.filter((c) => c.resolved).map((c) => c.name)));
const hidden = computed(() => new Set(columns.value.filter((c) => c.hidden).map((c) => c.name)));
const visible = computed(() => ordered.value.filter((t) => t.type === 'epic' && !hidden.value.has(t.column)));
const open = computed(() => visible.value.filter((t) => !resolved.value.has(t.column)));
const done = computed(() => visible.value.filter((t) => resolved.value.has(t.column)));
const epics = computed(() => [...open.value, ...done.value]);
const shownOpen = computed(() => open.value.filter((t) => matchesText(t, query.value)));
const shownDone = computed(() => done.value.filter((t) => matchesText(t, query.value)));
const doneShown = computed(() => doneChoice.value || (query.value !== '' && shownDone.value.length > 0));
const visibleCodes = computed(() =>
  [...shownOpen.value, ...(doneShown.value ? shownDone.value : [])].map((t) => t.code),
);
const none = computed(() => epics.value.length === 0);
const matches = computed(() => shownOpen.value.length + shownDone.value.length);
const noMatch = computed(() => query.value !== '' && matches.value === 0);
const countText = computed(() =>
  query.value === '' ? String(epics.value.length) : `${matches.value} of ${epics.value.length}`,
);

const known = (code) => epics.value.some((t) => t.code === code);

const readAll = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(PREFERENCES.planningEpics) ?? 'null');
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
};

// Writes this folder's entry with only the epics the project still has.
const save = () => {
  const dir = meta.value?.dir;
  if (!restored || !dir) return;
  const entry = { expanded: expanded.value.filter(known), done: doneChoice.value };
  try {
    localStorage.setItem(PREFERENCES.planningEpics, JSON.stringify({ ...readAll(), [dir]: entry }));
  } catch {
    // storage may be full or blocked; the choices are just not remembered
  }
};

// The watchers are shared by every caller, so they run once, in a scope no component owns.
/** @type {import('vue').EffectScope | undefined} */
let scope;

/** Creates the watchers on the shared state, once, inside the detached scope. */
const wire = () => {
  // Restores this folder's choices once the folder and the tickets are known. An epic that no longer exists is dropped.
  watch(
    [() => meta.value?.dir, () => ordered.value.length > 0],
    ([dir, ready]) => {
      if (restored || !dir || !ready) return;
      restored = true;
      const saved = readAll()[dir];
      if (saved && typeof saved === 'object') {
        if (Array.isArray(saved.expanded)) {
          expanded.value = saved.expanded.filter((code) => typeof code === 'string' && known(code));
        }
        if (typeof saved.done === 'boolean') doneChoice.value = saved.done;
      }
      save();
    },
    { immediate: true },
  );

  watch([expanded, doneChoice], save, { deep: true });

  let timer = 0;
  watch(text, () => {
    clearTimeout(timer);
    if (query.value === '') return;
    timer = setTimeout(() => {
      const n = matches.value;
      if (n === 0) announce('No epics match');
      else if (n === 1) announce('1 epic matches');
      else announce(`${count(n, 'epic')} match`);
    }, ANNOUNCE_DELAY);
  });
  onScopeDispose(() => clearTimeout(timer));
};

// The epic's tickets by group: the active sprint, each planned sprint by code, then the Backlog (every ticket of the
// epic in no sprint, done ones included). A group with no ticket of the epic is left out. Tickets keep planning order.
const groupsFor = (code) => {
  const mine = progressOf(code).tickets;
  const bySprint = (s) => mine.filter((t) => t.sprint === s.code);
  const groups = [
    ...(active.value
      ? [{ key: active.value.code, title: active.value.name, state: 'Active', tickets: bySprint(active.value) }]
      : []),
    ...planned.value.map((s) => ({ key: s.code, title: s.name, tickets: bySprint(s) })),
    { key: 'backlog', title: 'Backlog', tickets: mine.filter((t) => !t.sprint) },
  ];
  return groups.filter((g) => g.tickets.length > 0);
};

// closed.value is newest first already (usePlanningGroups sorts it so).
const closedFor = (code) => {
  const groups = closed.value
    .map((s) => ({ key: s.code, title: s.name, tickets: progressOf(code).tickets.filter((t) => t.sprint === s.code) }))
    .filter((g) => g.tickets.length > 0);
  return { count: groups.reduce((n, g) => n + g.tickets.length, 0), groups };
};

const isExpanded = (code) => expanded.value.includes(code);
const expand = (code) => {
  if (!isExpanded(code)) expanded.value = [...expanded.value, code];
};
const collapse = (code) => {
  expanded.value = expanded.value.filter((c) => c !== code);
};
const toggle = (code) => (isExpanded(code) ? collapse(code) : expand(code));
const toggleDone = () => {
  doneChoice.value = !doneChoice.value;
};
const marked = (value) => parts(value, query.value);

/**
 * The Epics card of the Planning page: the project's epics in planning order, the Filter epics text and what matches
 * it, which epics are expanded and whether the Done heading is open (both kept in this browser per project folder), and
 * an epic's tickets grouped by sprint. The text is never saved. The announcement of how many epics match waits for
 * typing to pause.
 *
 * @returns {{
 *   open: import('vue').ComputedRef<object[]>,
 *   done: import('vue').ComputedRef<object[]>,
 *   epics: import('vue').ComputedRef<object[]>,
 *   text: import('vue').Ref<string>,
 *   shownOpen: import('vue').ComputedRef<object[]>,
 *   shownDone: import('vue').ComputedRef<object[]>,
 *   visibleCodes: import('vue').ComputedRef<string[]>,
 *   none: import('vue').ComputedRef<boolean>,
 *   noMatch: import('vue').ComputedRef<boolean>,
 *   countText: import('vue').ComputedRef<string>,
 *   doneShown: import('vue').ComputedRef<boolean>,
 *   toggleDone: () => void,
 *   isExpanded: (code: string) => boolean,
 *   toggle: (code: string) => void,
 *   expand: (code: string) => void,
 *   collapse: (code: string) => void,
 *   marked: (text: string) => { text: string, mark?: boolean }[],
 *   groupsFor: (code: string) => { key: string, title: string, state?: string, tickets: object[] }[],
 *   closedFor: (code: string) => { count: number, groups: { key: string, title: string, tickets: object[] }[] },
 * }} The open epics, the done epics, both in the Epic menu's order, the Filter epics text, the open and done epics
 *   that match it, the codes of the epics the card shows, whether the project has no epic, whether the text matches
 *   none, the count the card's title shows ("5", or "1 of 5" while the text is set), whether the Done heading is open
 *   (the viewer's choice, or while the text matches a done epic) and its switch, whether an epic is expanded and the
 *   functions that flip, open and close it, the text split around the matches, an epic's tickets in the active sprint,
 *   each planned sprint and the Backlog, and its tickets in closed sprints, newest first, with their count.
 */
export const usePlanningEpics = () => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }
  return {
    open,
    done,
    epics,
    text,
    shownOpen,
    shownDone,
    visibleCodes,
    none,
    noMatch,
    countText,
    doneShown,
    toggleDone,
    isExpanded,
    toggle,
    expand,
    collapse,
    marked,
    groupsFor,
    closedFor,
  };
};
