import { computed, ref } from 'vue';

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
 * }} The count of the running batch with its verb (null when none runs), whether a batch is running, the function
 *   that moves the count on while keeping the verb, and the function that gives the reasons for the refused tickets
 *   of an outcome as one sentence.
 */
export const useBatch = () => {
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

  return { progress, isBusy, advance, reasons };
};
