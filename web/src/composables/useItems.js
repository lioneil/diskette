import { computed } from 'vue';

/**
 * Reads the rows of a list of objects: each item's identity from the key `itemValue` names and its text from the key
 * `itemTitle` names, with the original object kept as `raw` for any other field. A null `items` is an empty list.
 *
 * @template {Record<string, unknown>} T
 * @param {{ items?: T[] | null, itemTitle: string, itemValue: string }} props - The props `makeItemsProps` declares.
 * @returns {import('vue').ComputedRef<{ title: string, value: string, raw: T }[]>} One row per item, in order.
 */
export const useItems = (props) =>
  computed(() =>
    (props.items ?? []).map((raw) => ({
      title: /** @type {string} */ (raw[props.itemTitle]),
      value: /** @type {string} */ (raw[props.itemValue]),
      raw,
    })),
  );
