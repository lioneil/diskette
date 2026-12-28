import { computed, toValue } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useDueDate } from '@/composables/useDueDate.js';
import { useFormat } from '@/composables/useFormat.js';
import { usePriorityMark } from '@/composables/usePriorityMark.js';

/**
 * Provides how one value of a changed field reads. A value the field's own look cannot draw, such as a priority or a
 * date typed by hand, stays plain text.
 *
 * @param {import('vue').MaybeRefOrGetter<string>} field - The field the value belongs to.
 * @param {import('vue').MaybeRefOrGetter<string | number | unknown[] | undefined>} value - The value.
 * @returns {{
 *   kind: import('vue').ComputedRef<'none' | 'priority' | 'column' | 'text'>,
 *   text: import('vue').ComputedRef<string>,
 * }} What the value is drawn as, and its words.
 */
export const useTicketHistoryValue = (field, value) => {
  const { columnTitle } = useBoard();
  const { isDay } = useDueDate();
  const { formatDay } = useFormat();
  const { icon } = usePriorityMark(() => String(toValue(value) ?? ''));

  const text = computed(() => {
    const raw = toValue(value);
    const words = Array.isArray(raw) ? raw.join(', ') : String(raw ?? '');
    if (!words) return 'None';
    if (toValue(field) === 'column') return columnTitle(words);
    if (toValue(field) === 'due' && isDay(words)) return formatDay(words);
    return words;
  });
  const kind = computed(() => {
    if (String(toValue(value) ?? '') === '') return 'none';
    if (toValue(field) === 'priority' && icon.value) return 'priority';
    return toValue(field) === 'column' ? 'column' : 'text';
  });

  return { kind, text };
};
