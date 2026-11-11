import { computed, nextTick, onScopeDispose, ref, watch } from 'vue';
import { useFieldMenus } from '@/composables/useFieldMenus.js';
import { useFieldSave } from '@/composables/useFieldSave.js';
import { useFormat } from '@/composables/useFormat.js';
import { useMeta } from '@/composables/useMeta.js';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

// The fields edited in the popover, in the order their chips show.
const FIELDS = ['points', 'due', 'labels'];
const POP_NAME = { points: 'Edit points', due: 'Edit due date', labels: 'Edit labels' };
const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), [href]';

const pointsText = (n) => `${n} ${n === 1 ? 'point' : 'points'}`;
const shortDay = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const pad = (n) => String(n).padStart(2, '0');

// Today as a calendar day in the viewer's zone, to compare with a due date.
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/**
 * Provides what the drawer's field chips do. The menus hold the items of each menu and the chips the three fields
 * edited in the popover, set or empty. A popover edits points, the due date or the labels, and the draft holds its
 * text, which follows the ticket and is put back when a change is not sent.
 *
 * @param {() => import('@/api/tickets.js').Detail} ticket - Returns the open ticket.
 * @param {ReturnType<typeof import('@/composables/useTicketWrites.js').useTicketWrites>} writes - The store bound to
 *   the open ticket.
 * @param {object} els - The template refs.
 * @param {import('vue').Ref} els.root - The element around the chips.
 * @param {import('vue').Ref} els.pop - The popover.
 * @returns {{
 *   canWrite: import('vue').ComputedRef<boolean>,
 *   draft: import('vue').Ref<{ points: string, due: string, label: string }>,
 *   menus: import('vue').ComputedRef<{ type: import('@/composables/useDropMenu.js').MenuItem[], priority: import('@/composables/useDropMenu.js').MenuItem[], assignee: import('@/composables/useDropMenu.js').MenuItem[] }>,
 *   names: import('vue').ComputedRef<{ type: string, priority: string, assignee: string }>,
 *   chips: import('vue').ComputedRef<Array<{ field: string, term: string, text: string, label: string, empty: boolean, color?: 'error' | 'default' }>>,
 *   pick: (field: string, key: string) => void,
 *   step: (field: string, key: string) => void,
 *   flushStep: () => void,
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
 *   tooltip of each core chip, the three popover fields, set or empty, the function that applies a menu choice
 *   (pick(field, key)), the function that shows a choice stepped with the arrow keys at once and saves it once the keys
 *   have been still for 600 ms, the function that saves a stepped choice now, the function that opens a field's
 *   editor as a click on its chip would, the open popover
 *   with its field and the element that opened it (null when none is open), the popover's position, its accessible
 *   name, the refusal of the points, the function that opens a chip's popover or closes it when it is open, the
 *   function that closes the popover (and moves focus to the field's chip when refocusChip is true), the
 *   popover's keydown handler, the function that saves the points, the keydown handler of the date field, the pointer
 *   handler of the date field, the change handler of the date field, the function that saves the due date and closes
 *   the popover, the function that clears the due date, the function that adds the labels in a text, and the function
 *   that removes a label.
 */
export const useTicketFields = (ticket, writes, els) => {
  const { meta, canWrite } = useMeta();
  const { formatDay, cap } = useFormat();
  const { typeItems, priorityItems, assigneeItems } = useFieldMenus();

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

  const menus = computed(() => {
    const t = ticket();
    return {
      type: typeItems(t.type),
      priority: priorityItems(t.priority),
      assignee: assigneeItems(meta.value?.team ?? [], t.assignee || ''),
    };
  });

  // The accessible name and tooltip of each core chip.
  const names = computed(() => {
    const t = ticket();
    return {
      type: `Type: ${cap(t.type)}`,
      // A hand-written ticket file may leave out its priority.
      priority: `Priority: ${t.priority || 'None'}`,
      assignee: `Assignee: ${t.assignee || 'Unassigned'}`,
    };
  });

  const CHIP = {
    points: (t) =>
      t.points == null
        ? { term: 'Points', text: 'No points', label: 'Points: none', empty: true }
        : { term: 'Points', text: pointsText(t.points), label: `Points: ${pointsText(t.points)}`, empty: false },
    due: (t) =>
      !t.due
        ? { term: 'Due date', text: 'No due date', label: 'Due: none', empty: true }
        : {
            term: 'Due date',
            text: `Due ${shortDay(t.due)}`,
            label: `Due: ${formatDay(t.due)}`,
            empty: false,
            color: !t.resolved && t.due < today() ? 'error' : 'default',
          },
    labels: (t) =>
      t.labels?.length
        ? { term: 'Labels', text: '', label: `Labels: ${t.labels.join(', ')}`, empty: false }
        : { term: 'Labels', text: 'No labels', label: 'Labels: none', empty: true },
  };

  const chips = computed(() => FIELDS.map((f) => ({ field: f, ...CHIP[f](ticket()) })));

  const chipOf = (field) => els.root.value?.querySelector(`[data-field="${field}"]`) ?? null;
  // After a change the focus goes back to the field's chip.
  const refocus = (field) => nextTick(() => chipOf(field)?.focus());

  const save = useFieldSave(ticket, writes);
  const { step, flushStep } = save;

  const pick = (field, key) => {
    save.pick(field, key);
    refocus(field);
  };

  // ---------- The popover for points, the due date and the labels ----------
  const pop = ref(null);
  const popPos = ref({ top: 0, left: 0, maxHeight: 0 });
  const popName = computed(() => (pop.value ? POP_NAME[pop.value.field] : ''));

  const anchorOf = () => {
    if (!pop.value) return null;
    const anchor = chipOf(pop.value.field) || pop.value.opener;
    return anchor?.isConnected ? anchor : null;
  };

  // The anchor chip's height when the popover opened or the card last changed width. The popover is placed this far
  // below the chip's top, so a chip that only wraps onto more or fewer lines does not move it.
  let anchorHeight = 0;
  const measure = () => {
    anchorHeight = anchorOf()?.getBoundingClientRect().height ?? 0;
  };

  const place = () => {
    const anchor = anchorOf();
    if (!anchor) return;
    const r = anchor.getBoundingClientRect();
    const bottom = r.top + anchorHeight;
    const width = els.pop.value?.offsetWidth ?? 0;
    popPos.value = {
      top: bottom + 4,
      left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)),
      maxHeight: Math.max(160, window.innerHeight - bottom - 16),
    };
  };

  const sendDue = () => {
    const t = ticket();
    const value = draft.value.due;
    const input = els.pop.value?.querySelector('input[type="date"]');
    if (input?.validity.badInput || !DAY.test(value) || Number(value.slice(0, 4)) < 1000) return;
    if (value !== (t.due || '')) writes.setFields(t.code, { due: value }, `${t.code} due ${value}`);
  };

  // Closing puts back any text not sent. refocus moves the focus to the field's chip.
  const closePop = (refocusChip) => {
    const shown = pop.value;
    if (!shown) return;
    pop.value = null;
    unlisten();
    resetDraft();
    draft.value.label = '';
    pointsError.value = '';
    if (refocusChip) nextTick(() => (chipOf(shown.field) || shown.opener)?.focus());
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

  // Dragging the drawer's edge moves the card between layouts without a window resize, so the card's own width
  // places the popover again. The observer reports its first size when it starts, which is not a change.
  let observer = null;
  const watchCard = () => {
    if (typeof ResizeObserver === 'undefined' || !els.root.value) return;
    let width = null;
    observer = new ResizeObserver((entries) => {
      const next = entries[entries.length - 1].contentRect.width;
      if (width !== null && next !== width) {
        measure();
        place();
      }
      width = next;
    });
    observer.observe(els.root.value);
  };

  const listen = () => {
    watchCard();
    document.addEventListener('keydown', escape, true);
    document.addEventListener('mousedown', outside);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
  };
  const unlisten = () => {
    observer?.disconnect();
    observer = null;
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
    nextTick(() => {
      measure();
      place();
    });
  };

  // A chip's click opens its popover, or closes it when it is open.
  const togglePop = (field) => {
    if (pop.value?.field !== field) showPop(field, chipOf(field));
    else if (field === 'due') saveDue();
    else closePop(true);
  };

  // A drawer key opens a field's editor as a click on its chip would; the labels open their popover from their chip.
  const openField = (field) => {
    const chip = chipOf(field);
    if (!chip) return;
    chip.scrollIntoView({ block: 'nearest' });
    // A scroll's event fires on the next frame and an open menu closes on any scroll, so the field opens after it.
    requestAnimationFrame(() => (field === 'labels' ? showPop('labels', chip) : chip.click()));
  };

  // A chip changes its width and its lines as its field is set or cleared, and the labels chip wraps onto more or fewer
  // lines as labels change. The popover is placed again from the chip's top and the height it had when the popover
  // opened, so it follows the chip without shifting by a line, which would move the remove buttons under the pointer.
  watch(chips, () => nextTick(place));
  watch(
    () => ticket().code,
    () => closePop(false),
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

  // Points take a whole number of zero or more. An empty field clears the points of a ticket that has them and
  // puts the draft back on one that has none; anything else, a number the browser could not read among it, is
  // refused with a hint and sends nothing.
  const savePoints = () => {
    const t = ticket();
    const input = els.pop.value?.querySelector('input');
    const raw = String(draft.value.points ?? '').trim();
    if (raw === '' && !input?.validity.badInput) {
      if (t.points != null) {
        writes.setFields(t.code, { points: null }, `${t.code} has no points`);
        closePop(true);
        return;
      }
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
