import { computed, nextTick, onScopeDispose, ref, watch } from 'vue';
import IconCalendar from '@/components/icons/IconCalendar.vue';
import IconCornerDownRight from '@/components/icons/IconCornerDownRight.vue';
import IconExternalLink from '@/components/icons/IconExternalLink.vue';
import IconHash from '@/components/icons/IconHash.vue';
import IconTag from '@/components/icons/IconTag.vue';
import IconTimer from '@/components/icons/IconTimer.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useFieldMenus } from '@/composables/useFieldMenus.js';
import { useFormat } from '@/composables/useFormat.js';
import { useMeta } from '@/composables/useMeta.js';
import { useSprints } from '@/composables/useSprints.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

// The fields shown only once set, in the order their chips appear, and their names in the Add menu.
const OPTIONAL = ['points', 'sprint', 'due', 'parent', 'labels'];
const ADD_LABEL = { points: 'Points', sprint: 'Sprint', due: 'Due date', parent: 'Parent', labels: 'Labels' };
// The icon of each Add row.
const ADD_ICON = {
  points: IconHash,
  sprint: IconTimer,
  due: IconCalendar,
  parent: IconCornerDownRight,
  labels: IconTag,
};
const POP_NAME = { points: 'Edit points', due: 'Edit due date', labels: 'Edit labels' };
// The key of the Parent menu's first item, which opens the parent instead of choosing it.
const OPEN = '#open';
// How long the arrow keys must be still before a stepped choice is saved, in milliseconds.
const STEP_WAIT = 600;
const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), [href]';

const VOWELS = ['a', 'e', 'i', 'o', 'u'];
const article = (word) => (VOWELS.includes(word[0]) ? 'an' : 'a');
const pointsText = (n) => `${n} ${n === 1 ? 'point' : 'points'}`;
const shortDay = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const pad = (n) => String(n).padStart(2, '0');

// Today as a calendar day in the viewer's zone, to compare with a due date.
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const isSet = (t, f) => {
  if (f === 'points') return t.points != null;
  if (f === 'labels') return (t.labels?.length ?? 0) > 0;
  return !!t[f];
};
// An epic heads the tree, so it takes no parent.
const offered = (t, f) => !(f === 'parent' && t.type === 'epic');

/**
 * Provides what the drawer's field chips do. The menus hold the items of each menu and the chips the optional fields
 * that are set. A popover edits points, the due date or the labels, and the draft holds its text, which follows the
 * ticket and is put back when a change is not sent.
 *
 * @param {() => import('@/api/tickets.js').Detail} ticket - Returns the open ticket.
 * @param {ReturnType<typeof import('@/composables/useTicketWrites.js').useTicketWrites>} writes - The store bound to
 *   the open ticket.
 * @param {object} els - The template refs.
 * @param {import('vue').Ref} els.root - The element around the chips.
 * @param {import('vue').Ref<{ show: (el: globalThis.HTMLElement, from?: globalThis.HTMLElement, at?: { x: number, y: number } | null) => Promise<void>, hide: () => void } | null>} els.late - The
 *   menu that opens Sprint or Parent from Add before their chip exists.
 * @param {import('vue').Ref} els.pop - The popover.
 * @returns {{
 *   canWrite: import('vue').ComputedRef<boolean>,
 *   draft: import('vue').Ref<{ points: string, due: string, label: string }>,
 *   menus: import('vue').ComputedRef<{ type: import('@/composables/useDropMenu.js').MenuItem[], priority: import('@/composables/useDropMenu.js').MenuItem[], column: import('@/composables/useDropMenu.js').MenuItem[], assignee: import('@/composables/useDropMenu.js').MenuItem[], sprint: import('@/composables/useDropMenu.js').MenuItem[], parent: import('@/composables/useDropMenu.js').MenuItem[], add: import('@/composables/useDropMenu.js').MenuItem[] }>,
 *   names: import('vue').ComputedRef<{ type: string, priority: string, column: string, assignee: string }>,
 *   chips: import('vue').ComputedRef<Array<{ field: string, text: string, label: string, menu?: string, type?: 'error' | 'default', variant?: 'ghost' }>>,
 *   pick: (field: string, key: string) => void,
 *   step: (field: string, key: string) => void,
 *   flushStep: () => void,
 *   lateItems: import('vue').ComputedRef<import('@/composables/useDropMenu.js').MenuItem[]>,
 *   pickLate: (key: string) => void,
 *   add: (field: string) => void,
 *   openField: (field: string) => void,
 *   pop: import('vue').Ref<{ field: string, opener: globalThis.HTMLElement | null } | null>,
 *   popPos: import('vue').Ref<{ top: number, left: number, maxHeight: number }>,
 *   popName: import('vue').ComputedRef<string>,
 *   pointsError: import('vue').Ref<string>,
 *   togglePop: (field: string) => void,
 *   closePop: (refocusChip?: boolean) => void,
 *   popKey: (e: globalThis.KeyboardEvent) => void,
 *   savePoints: () => void,
 *   keyDue: (e: globalThis.KeyboardEvent) => void,
 *   pointerDue: () => void,
 *   changeDue: () => void,
 *   saveDue: () => void,
 *   clearDue: () => void,
 *   addLabel: (text: string) => void,
 *   removeLabel: (label: string) => void,
 * }} Whether the board may change tickets, the popover's draft text, the items of each menu, the accessible name and
 *   tooltip of each core chip, the optional fields that are set, the function that applies a menu choice (pick(field,
 *   key)), the function that shows a choice stepped with the arrow keys at once and saves it once the keys have been
 *   still for 600 ms, the function that saves a stepped choice now, the items of the menu that Sprint or Parent opens
 *   from Add with none marked chosen, the function that applies a choice from that menu, the function that opens a
 *   field's editor from Add, the function that opens a field's editor as a click on its chip would, the open popover
 *   with its field and the element that opened it (null when none is open), the popover's position, its accessible
 *   name, the refusal of the points, the function that opens a chip's popover or closes it when it is open, the
 *   function that closes the popover (and moves focus to the field's chip, or to Add, when refocusChip is true), the
 *   popover's keydown handler, the function that saves the points, the keydown handler of the date field, the pointer
 *   handler of the date field, the change handler of the date field, the function that saves the due date and closes
 *   the popover, the function that clears the due date, the function that adds the labels in a text, and the function
 *   that removes a label.
 */
export const useTicketFields = (ticket, writes, els) => {
  const { meta, canWrite } = useMeta();
  const { tickets, columnTitle, columnDot } = useBoard();
  const { sprints, loadSprints } = useSprints();
  const { formatDay, cap } = useFormat();
  const { open: openTicket } = useTicketRoute();
  const { mark, typeItems, priorityItems, assigneeItems, sprintItems } = useFieldMenus();

  loadSprints();

  const draft = ref({ points: '', due: '', label: '' });
  const pointsError = ref('');
  const resetDraft = () => {
    const t = ticket();
    draft.value.points = t.points == null ? '' : String(t.points);
    draft.value.due = t.due || '';
  };
  watch(() => [ticket().code, ticket().points, ticket().due], resetDraft, { immediate: true });
  watch(
    () => draft.value.points,
    () => {
      pointsError.value = '';
    },
  );

  const sprintName = (code) => sprints.value.find((s) => s.code === code)?.name || code;

  const menus = computed(() => {
    const t = ticket();
    const opener = t.parent ? [{ key: OPEN, label: `Open ${t.parent}`, icon: IconExternalLink, role: 'menuitem' }] : [];
    return {
      type: typeItems(t.type),
      priority: priorityItems(t.priority),
      column: mark(
        (meta.value?.columns ?? [])
          .filter((c) => !c.hidden)
          .map((c) => ({ key: c.name, label: columnTitle(c.name), dot: columnDot(c.name) })),
        t.column,
      ),
      assignee: assigneeItems(meta.value?.team ?? [], t.assignee || ''),
      sprint: sprintItems(sprints.value, t.sprint || ''),
      parent: [
        ...opener,
        ...mark(
          [
            ...tickets.value
              .filter((x) => x.type === 'epic' && x.code !== t.code)
              .map((x) => ({ key: x.code, label: `${x.code} ${x.title}` })),
            { key: '', label: 'No parent' },
          ],
          t.parent || '',
        ),
      ],
      add: OPTIONAL.filter((f) => !isSet(t, f) && offered(t, f)).map((f) => ({
        key: f,
        label: ADD_LABEL[f],
        icon: ADD_ICON[f],
      })),
    };
  });

  // The accessible name and tooltip of each core chip.
  const names = computed(() => {
    const t = ticket();
    return {
      type: `Type: ${cap(t.type)}`,
      // A hand-written ticket file may leave out its priority.
      priority: `Priority: ${t.priority || 'None'}`,
      column: `Column: ${columnTitle(t.column)}`,
      assignee: `Assignee: ${t.assignee || 'Unassigned'}`,
    };
  });

  const CHIP = {
    points: (t) => ({ text: pointsText(t.points), label: `Points: ${pointsText(t.points)}` }),
    sprint: (t) => ({ text: sprintName(t.sprint), label: `Sprint: ${sprintName(t.sprint)}`, menu: 'sprint' }),
    due: (t) => ({
      text: `Due ${shortDay(t.due)}`,
      label: `Due: ${formatDay(t.due)}`,
      type: !t.resolved && t.due < today() ? 'error' : 'default',
    }),
    parent: (t) => ({ text: t.parent, label: `Parent: ${t.parent}`, menu: 'parent' }),
    labels: (t) => ({ text: '', label: `Labels: ${t.labels.join(', ')}`, variant: 'ghost' }),
  };

  const chips = computed(() => {
    const t = ticket();
    return OPTIONAL.filter((f) => isSet(t, f) && offered(t, f)).map((f) => ({ field: f, ...CHIP[f](t) }));
  });

  const chipOf = (field) => els.root.value?.querySelector(`[data-f="${field}"]`) ?? null;
  // Where a field's chip will appear once it is set: before the next optional chip that is shown, or Add.
  const slotAfter = (field) => {
    for (const f of OPTIONAL.slice(OPTIONAL.indexOf(field) + 1)) {
      const c = chipOf(f);
      if (c) return c;
    }
    return chipOf('add');
  };
  // After a change the focus goes to the field's chip, or to Add when the chip is gone.
  const refocus = (field) => nextTick(() => (chipOf(field) || chipOf('add'))?.focus());

  const SAID = {
    type: (code, key) => `${code} is now ${article(key)} ${key}`,
    priority: (code, key) => `${code} priority set to ${key}`,
    assignee: (code, key) => (key ? `${code} assigned to ${key}` : `${code} unassigned`),
    sprint: (code, key) => (key ? `${code} added to ${key}` : `${code} taken out of its sprint`),
    parent: (code, key) => (key ? `${code} parent set to ${key}` : `${code} has no parent`),
  };

  const pick = (field, key) => {
    const t = ticket();
    if (key === OPEN) {
      openTicket(t.parent);
      return;
    }
    if (key !== (t[field] || '')) {
      if (field === 'column') writes.move(t.code, key, null);
      else writes.setFields(t.code, { [field]: key }, SAID[field](t.code, key));
    }
    refocus(field);
  };

  // A choice stepped with the arrow keys shows at once and is saved once the keys have been still for STEP_WAIT, so a
  // run of presses makes one write. queued is { code, field, from, key }: the ticket the steps were made on, so a
  // switch to another ticket cannot send them to it, the value it had, and the value chosen now.
  let queued = null;
  let timer = null;

  const flush = (keepalive) => {
    clearTimeout(timer);
    const q = queued;
    queued = null;
    if (!q) return;
    writes.preview(q.code, { [q.field]: q.from });
    if (q.key === (q.from || '')) return;
    if (q.field === 'column') writes.move(q.code, q.key, null, keepalive);
    else writes.setFields(q.code, { [q.field]: q.key }, SAID[q.field](q.code, q.key), keepalive);
  };

  const flushStep = () => flush(false);

  const step = (field, key) => {
    const t = ticket();
    if (queued && (queued.code !== t.code || queued.field !== field)) flushStep();
    queued ??= { code: t.code, field, from: t[field], key };
    queued.key = key;
    writes.preview(t.code, { [field]: key });
    clearTimeout(timer);
    timer = setTimeout(flushStep, STEP_WAIT);
  };

  // A live update or a save echo during the wait brings the server's value, so the stepped one is shown again and the
  // next press steps from it.
  watch(ticket, (t) => {
    if (queued && t.code === queued.code && t[queued.field] !== queued.key) {
      writes.preview(queued.code, { [queued.field]: queued.key });
    }
  });

  // The page going away does not unmount the drawer, so a step still waiting is sent from here.
  const sendStep = () => flush(true);
  window.addEventListener('pagehide', sendStep);
  onScopeDispose(() => {
    window.removeEventListener('pagehide', sendStep);
    flushStep();
  });

  // Sprint or Parent picked from Add: its menu opens where the chip will appear, with nothing marked as chosen.
  const late = ref('sprint');
  const lateItems = computed(() => menus.value[late.value].map((it) => ({ ...it, checked: false })));
  const pickLate = (key) => pick(late.value, key);

  // ---------- The popover for points, the due date and the labels ----------
  const pop = ref(null);
  const popPos = ref({ top: 0, left: 0, maxHeight: 0 });
  const popName = computed(() => (pop.value ? POP_NAME[pop.value.field] : ''));

  const place = () => {
    if (!pop.value) return;
    const anchor = chipOf(pop.value.field) || slotAfter(pop.value.field) || pop.value.opener;
    if (!anchor?.isConnected) return;
    const r = anchor.getBoundingClientRect();
    const width = els.pop.value?.offsetWidth ?? 0;
    popPos.value = {
      top: r.bottom + 4,
      left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)),
      maxHeight: Math.max(160, window.innerHeight - r.bottom - 16),
    };
  };

  const sendDue = () => {
    const t = ticket();
    const value = draft.value.due;
    const input = els.pop.value?.querySelector('input[type="date"]');
    if (input?.validity.badInput || !DAY.test(value) || Number(value.slice(0, 4)) < 1000) return;
    if (value !== (t.due || '')) writes.setFields(t.code, { due: value }, `${t.code} due ${value}`);
  };

  // Closing puts back any text not sent. refocus moves the focus to the field's chip, or to Add.
  const closePop = (refocusChip) => {
    const shown = pop.value;
    if (!shown) return;
    pop.value = null;
    unlisten();
    resetDraft();
    draft.value.label = '';
    pointsError.value = '';
    if (refocusChip) nextTick(() => (chipOf(shown.field) || chipOf('add') || shown.opener)?.focus());
  };

  const saveDue = () => {
    sendDue();
    closePop(true);
  };

  const outside = (e) => {
    const opener = pop.value?.opener;
    const chip = pop.value && chipOf(pop.value.field);
    if (els.pop.value?.contains(e.target) || opener?.contains(e.target) || chip?.contains(e.target)) return;
    if (pop.value.field === 'due') sendDue();
    closePop(false);
  };

  // Escape inside the popover is handled there. With the focus elsewhere, on the page after a click, it still closes
  // the popover first and leaves the drawer open.
  const escape = (e) => {
    if (e.key !== 'Escape' || els.pop.value?.contains(document.activeElement)) return;
    e.preventDefault();
    e.stopPropagation();
    closePop(true);
  };

  const listen = () => {
    document.addEventListener('keydown', escape, true);
    document.addEventListener('mousedown', outside);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
  };
  const unlisten = () => {
    document.removeEventListener('keydown', escape, true);
    document.removeEventListener('mousedown', outside);
    window.removeEventListener('resize', place);
    window.removeEventListener('scroll', place, true);
  };

  const showPop = (field, opener) => {
    if (pop.value?.field === 'due') sendDue();
    if (pop.value) closePop(false);
    resetDraft();
    draft.value.label = '';
    pointsError.value = '';
    pop.value = { field, opener };
    listen();
    nextTick(place);
  };

  // A chip's click opens its popover, or closes it when it is open.
  const togglePop = (field) => {
    if (pop.value?.field !== field) showPop(field, chipOf(field));
    else if (field === 'due') saveDue();
    else closePop(true);
  };

  // A field picked from Add opens its editor where its chip will appear.
  const add = (field) => {
    const opener = chipOf('add');
    const anchor = slotAfter(field) || opener;
    if (field === 'sprint' || field === 'parent') {
      late.value = field;
      els.late.value?.show(anchor, opener);
    } else showPop(field, opener);
  };

  // A drawer key opens a field's editor as a click on its chip would. The labels open their popover from their chip,
  // or from Add while the ticket has none.
  const openField = (field) => {
    const chip = chipOf(field);
    chip?.scrollIntoView({ block: 'nearest' });
    if (field !== 'labels') chip?.click();
    else if (chip) showPop('labels', chip);
    else add('labels');
  };

  // The chips move as fields are set and cleared, so the popover follows its anchor.
  watch(chips, () => nextTick(place));
  watch(
    () => ticket().code,
    () => {
      flushStep();
      closePop(false);
      els.late.value?.hide();
    },
  );

  const popKey = (e) => {
    if (e.key === 'Escape' && !e.defaultPrevented) {
      e.preventDefault();
      closePop(true);
    } else if (e.key === 'Tab') {
      const list = [...(els.pop.value?.querySelectorAll(FOCUSABLE) ?? [])];
      if (!list.length) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  // Points take a whole number of zero or more. An empty field puts the old value back; anything else, a number
  // the browser could not read among it, is refused with a hint and sends nothing.
  const savePoints = () => {
    const t = ticket();
    const input = els.pop.value?.querySelector('input');
    const raw = String(draft.value.points ?? '').trim();
    if (raw === '' && !input?.validity.badInput) {
      resetDraft();
      nextTick(() => input?.select());
      return;
    }
    if (!/^\d+$/.test(raw)) {
      pointsError.value = 'Points are a whole number';
      return;
    }
    const n = Number(raw);
    if (n !== t.points) writes.setFields(t.code, { points: n }, `${t.code} set to ${pointsText(n)}`);
    closePop(true);
  };

  // A typed date stays a draft: the browser reports a change on every keystroke once the text parses, which would
  // send 0002-11-02 and 0020-11-02 on the way to 2026-11-02. The date is sent once, on Enter, on Done, or when the
  // popover closes other than by Escape. A change that follows no typing, the calendar picker's choice, is sent at
  // once. A half-typed date reads as empty with badInput set, and a year below 1000 is a step on the way; neither
  // is sent, and Clear date is the one way to remove a date.
  let typing = false;
  const keyDue = (e) => {
    if (e.altKey) typing = false;
    else if (!['Tab', 'Enter', 'Escape', 'Shift'].includes(e.key)) typing = true;
  };
  const pointerDue = () => {
    typing = false;
  };
  const changeDue = () => {
    if (!typing) sendDue();
  };
  const clearDue = () => {
    const t = ticket();
    if (t.due) writes.setFields(t.code, { due: '' }, `${t.code} has no due date`);
    closePop(true);
  };

  const setLabels = (labels) => {
    const code = ticket().code;
    writes.setFields(
      code,
      { labels },
      labels.length ? `Labels of ${code} set to ${labels.join(', ')}` : `${code} has no labels`,
    );
  };

  const addLabel = (text) => {
    const labels = ticket().labels || [];
    const added = String(text ?? '')
      .split(',')
      .map((x) => x.trim().replace(/\s+/g, '-'))
      .filter((x) => x && !labels.includes(x));
    draft.value.label = '';
    if (added.length) setLabels([...labels, ...new Set(added)]);
  };

  const removeLabel = (label) => {
    const labels = ticket().labels || [];
    if (labels.includes(label)) setLabels(labels.filter((l) => l !== label));
    // The remove button goes with its label, so the focus moves to the field.
    nextTick(() => els.pop.value?.querySelector('input')?.focus());
  };

  onScopeDispose(unlisten);

  return {
    canWrite,
    draft,
    menus,
    names,
    chips,
    pick,
    step,
    flushStep,
    lateItems,
    pickLate,
    add,
    openField,
    pop,
    popPos,
    popName,
    pointsError,
    togglePop,
    closePop,
    popKey,
    savePoints,
    keyDue,
    pointerDue,
    changeDue,
    saveDue,
    clearDue,
    addLabel,
    removeLabel,
  };
};
