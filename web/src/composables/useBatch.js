import { computed, ref } from 'vue';
import { useFormat } from '@/composables/useFormat.js';

// Joins the codes a toast names, as "A, B and C".
const LIST = new Intl.ListFormat('en');

// One batch runs at a time, and the bar and the row menu read the same one.
/** @type {import('vue').Ref<{ done: number, total: number, verb: string } | null>} */
const progress = ref(null);
const isBusy = computed(() => progress.value !== null);

// A server message as a sentence: its first letter capitalized and a full stop added when it has none.
const sentence = (text) => {
  const trimmed = text.trim();
  return `${trimmed.charAt(0).toUpperCase()}${trimmed.slice(1)}${/[.!?]$/.test(trimmed) ? '' : '.'}`;
};

/**
 * The busy state of a batch, shared by every surface that runs one, with the count of the running batch and the
 * sentence that gives the reasons for the tickets a batch refused.
 *
 * @returns {{
 *   progress: import('vue').Ref<{ done: number, total: number, verb: string } | null>,
 *   isBusy: import('vue').ComputedRef<boolean>,
 *   advance: (done: number, total: number) => void,
 *   reasons: (outcome: { refused: { code: string, conflict?: boolean, message?: string }[] }) => string,
 *   editSentence: (options: {
 *     field: 'priority' | 'assignee',
 *     value: string,
 *     one: string | null,
 *     outcome: { moved: string[], refused: { code: string, conflict?: boolean, message?: string }[] },
 *   }) => string,
 *   removalSentence: (options: {
 *     done: string,
 *     fail: string,
 *     one: string | null,
 *     outcome: { moved: string[], refused: { code: string, conflict?: boolean, message?: string }[] },
 *   }) => string,
 * }} The count of the running batch with its verb (null when none runs), whether a batch is running, the function
 *   that moves the count on while keeping the verb, and the function that gives the reasons for the refused tickets
 *   of an outcome as one sentence, the sentence that says the result of a priority or assignee edit, and the sentence that
 *   says the result of an archive or a delete.
 */
export const useBatch = () => {
  const { count } = useFormat();

  // Moves the count of the running batch on, keeping its verb.
  const advance = (done, total) => {
    progress.value = { ...progress.value, done, total };
  };

  // The reasons a batch gives for the tickets the server refused.
  const reasons = ({ refused }) => {
    const conflicts = refused.filter((r) => r.conflict).map((r) => r.code);
    const message = refused.find((r) => r.message)?.message;
    return [conflicts.length ? `${LIST.format(conflicts)} changed elsewhere.` : '', message ? sentence(message) : '']
      .filter(Boolean)
      .join(' ');
  };

  // The sentence of an edit: value is the picked value, '' clearing the assignee, and one is the code of the ticket
  // when only one was selected, which the sentence names as the move batches do.
  const editSentence = ({ field, value, one, outcome }) => {
    const { moved, refused } = outcome;
    if (moved.length === 0 && refused.length === 0) {
      if (field === 'priority') {
        return one ? `${one} already has priority ${value}` : `Those tickets already have priority ${value}`;
      }
      if (one) return value ? `${one} is already assigned to ${value}` : `${one} is already unassigned`;
      return value ? `Those tickets are already assigned to ${value}` : 'Those tickets are already unassigned';
    }
    if (moved.length === 0) return `Could not update ${one ?? 'the tickets'}. ${reasons(outcome)}`.trim();
    const total = moved.length + refused.length;
    let of = one ?? count(moved.length, 'ticket');
    if (refused.length > 0) of = `${moved.length} of ${total} tickets`;
    let text = `Set priority ${value} on ${of}`;
    if (field === 'assignee') text = value ? `Assigned ${of} to ${value}` : `Unassigned ${of}`;
    return refused.length > 0 ? `${text}. ${reasons(outcome)}` : text;
  };

  // The sentence of an archive or a delete: done and fail are the verb in the past tense and in the plain form.
  const removalSentence = ({ done, fail, one, outcome }) => {
    const { moved, refused } = outcome;
    let text = `${done} ${one ?? count(moved.length, 'ticket')}`;
    if (moved.length === 0) text = `Could not ${fail} ${one ?? 'the tickets'}. ${reasons(outcome)}`;
    else if (refused.length > 0) {
      text = `${done} ${moved.length} of ${moved.length + refused.length} tickets. ${reasons(outcome)}`;
    }
    return text;
  };

  return { progress, isBusy, advance, reasons, editSentence, removalSentence };
};
