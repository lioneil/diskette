import { computed, ref } from 'vue';
import { useClipboard } from '@/composables/useClipboard.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useSprintDays } from '@/composables/useSprintDays.js';
import { usePlanningFocus } from '@/composables/usePlanningFocus.js';
import { useSprints } from '@/composables/useSprints.js';
import { useSprintWrites } from '@/composables/useSprintWrites.js';

const FIELDS = ['name', 'start', 'end', 'goal'];
const blank = () => ({ name: '', start: '', end: '', goal: '' });

/**
 * A new sprint's form, with its dates suggested as two weeks from today: today, and the last day of the second week.
 *
 * @returns {{ name: string, start: string, end: string, goal: string }} The form.
 */
const suggested = () => {
  const { todayISO } = useSprintDays();
  const day = new Date();
  const start = todayISO(day);
  day.setDate(day.getDate() + 13);
  return { ...blank(), start, end: todayISO(day) };
};
const fromSprint = (s) => ({ name: s.name ?? '', start: s.start ?? '', end: s.end ?? '', goal: s.goal ?? '' });

// The dialog's state is shared by the heading button, the empty state, the menus, the N key and the palette. The sprint
// is the one being edited as the page read it (null when planning), and hash is the hash of its file at that time.
const sprint = ref(null);
const form = ref(blank());
const error = ref('');
const startError = ref('');
const endError = ref('');
const conflict = ref(null);
const isBusy = ref(false);
let hash = '';

/**
 * The dialog that plans a sprint or edits one: open() plans, open(sprint) edits. Save sends only what changed, with
 * the hash the sprint had when the dialog opened, so a change made elsewhere meanwhile comes back as a conflict that
 * keeps the typed values. A refusal from the server is toasted and leaves the dialog as it is.
 *
 * @returns {{
 *   isOpen: import('vue').ComputedRef<boolean>,
 *   title: import('vue').ComputedRef<string>,
 *   code: import('vue').ComputedRef<string>,
 *   form: import('vue').Ref<{ name: string, start: string, end: string, goal: string }>,
 *   error: import('vue').Ref<string>,
 *   startError: import('vue').Ref<string>,
 *   endError: import('vue').Ref<string>,
 *   conflict: import('vue').Ref<{ hash: string } | null>,
 *   isBusy: import('vue').Ref<boolean>,
 *   isStartLocked: import('vue').ComputedRef<boolean>,
 *   isEndLocked: import('vue').ComputedRef<boolean>,
 *   isStartRequired: import('vue').ComputedRef<boolean>,
 *   isEndRequired: import('vue').ComputedRef<boolean>,
 *   open: (target?: object | null) => void,
 *   close: () => void,
 *   submit: () => Promise<void>,
 *   takeTheirs: () => Promise<void>,
 *   keepMine: () => Promise<void>,
 *   copyMine: () => Promise<boolean>,
 * }} The dialog's state and actions.
 */
export const useSprintDialog = () => {
  const overlay = useOverlay();
  const { sprints, reloadSprints } = useSprints();
  const { copy } = useClipboard();
  const writes = useSprintWrites();
  const { focusGroup } = usePlanningFocus();

  const isOpen = computed(() => overlay.active.value === 'sprint');
  const title = computed(() => (sprint.value ? `Edit ${sprint.value.code}` : 'Plan a sprint'));
  const code = computed(() => sprint.value?.code ?? '');
  // The server refuses a changed date where the state locks it, so the dialog does not offer the field.
  const isStartLocked = computed(() => sprint.value?.state === 'closed');
  const isEndLocked = computed(() => sprint.value?.state === 'closed');
  const isStartRequired = computed(() => sprint.value?.state === 'active');
  const isEndRequired = computed(() => sprint.value?.state === 'active');

  const open = (target = null) => {
    sprint.value = target;
    hash = target?.hash ?? '';
    form.value = target ? fromSprint(target) : suggested();
    error.value = '';
    startError.value = '';
    endError.value = '';
    conflict.value = null;
    overlay.open('sprint');
  };

  const close = () => overlay.close();

  const trimmed = (f) => ({ ...f, name: f.name.trim(), goal: f.goal.trim() });

  // The fields that differ from the sprint as it was read.
  const changes = () => {
    const was = trimmed(fromSprint(sprint.value));
    const now = trimmed(form.value);
    return Object.fromEntries(FIELDS.filter((key) => now[key] !== was[key]).map((key) => [key, now[key]]));
  };

  // A new sprint sends the fields that have a value.
  const created = () => {
    const now = trimmed(form.value);
    return Object.fromEntries(FIELDS.filter((key) => now[key] !== '').map((key) => [key, now[key]]));
  };

  const submit = async () => {
    if (isBusy.value) return;
    const isNameMissing = !form.value.name.trim();
    const isStartMissing = isStartRequired.value && !form.value.start;
    const isEndMissing = isEndRequired.value && !form.value.end;
    error.value = isNameMissing ? 'Sprint name is required' : '';
    startError.value = isStartMissing ? 'Start date is required' : '';
    endError.value = isEndMissing ? 'End date is required' : '';
    if (isNameMissing || isStartMissing || isEndMissing) return;
    const edits = sprint.value ? changes() : null;
    if (edits && Object.keys(edits).length === 0) {
      close();
      return;
    }
    isBusy.value = true;
    try {
      const saved = sprint.value ? await writes.edit(sprint.value.code, edits, hash) : await writes.plan(created());
      if (!saved) return;
      close();
      focusGroup(saved.code);
    } catch (e) {
      conflict.value = { hash: e.hash };
    } finally {
      isBusy.value = false;
    }
  };

  // Replaces the typed values with the sprint on disk.
  const takeTheirs = async () => {
    await reloadSprints();
    const fresh = sprints.value.find((s) => s.code === sprint.value.code);
    if (!fresh) {
      close();
      return;
    }
    sprint.value = fresh;
    hash = fresh.hash;
    form.value = fromSprint(fresh);
    error.value = '';
    startError.value = '';
    endError.value = '';
    conflict.value = null;
  };

  // Saves the typed values over the sprint on disk, with the hash the conflict reported.
  const keepMine = () => {
    hash = conflict.value.hash;
    conflict.value = null;
    return submit();
  };

  const copyMine = () => {
    const f = form.value;
    const text = [f.name, [f.start, f.end].filter(Boolean).join(' to '), f.goal].filter(Boolean).join('\n');
    return copy(text, 'Copied your changes');
  };

  return {
    isOpen,
    title,
    code,
    form,
    error,
    startError,
    endError,
    conflict,
    isBusy,
    isStartLocked,
    isEndLocked,
    isStartRequired,
    isEndRequired,
    open,
    close,
    submit,
    takeTheirs,
    keepMine,
    copyMine,
  };
};
