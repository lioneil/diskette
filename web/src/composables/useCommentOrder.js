import { computed, ref } from 'vue';
import { PREFERENCES } from '@/preferences.js';

const KEY = PREFERENCES.commentOrder;
const ORDERS = [
  { key: 'newest', label: 'Newest first' },
  { key: 'oldest', label: 'Oldest first' },
];

/**
 * Reads the saved order.
 *
 * @returns {'newest' | 'oldest'} The saved order, or newest for any value it cannot read.
 */
const stored = () => {
  try {
    return localStorage.getItem(KEY) === 'oldest' ? 'oldest' : 'newest';
  } catch {
    return 'newest';
  }
};

// The order of every ticket's comment threads.
/** @type {import('vue').Ref<'newest' | 'oldest'>} */
const order = ref(stored());

const orderItems = computed(() => ORDERS.map((o) => ({ ...o, checked: o.key === order.value })));
const orderLabel = computed(() => ORDERS.find((o) => o.key === order.value).label);

/** Sets the order and saves it. */
const setOrder = (key) => {
  order.value = key;
  try {
    localStorage.setItem(KEY, key);
  } catch {
    // Storage may be blocked, and then the choice lasts until the page closes.
  }
};

/**
 * Provides the order of the comment threads in the ticket drawer, kept in this browser. The state is shared, so one
 * choice applies to every ticket.
 *
 * @returns {{
 *   order: import('vue').Ref<'newest' | 'oldest'>,
 *   orderItems: import('vue').ComputedRef<{ key: string, label: string, checked: boolean }[]>,
 *   orderLabel: import('vue').ComputedRef<string>,
 *   setOrder: (key: 'newest' | 'oldest') => void,
 * }} The order in use, the choices with the current one checked, the label of the current choice, and the function
 *   that sets the order and saves it.
 */
export const useCommentOrder = () => {
  return { order, orderItems, orderLabel, setOrder };
};
