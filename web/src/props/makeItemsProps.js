import { useMerge } from '@/composables/useMerge.js';

const { merge } = useMerge();

const itemsProps = {
  /** The items to list, one row each. */
  items: { type: /** @type {import('vue').PropType<Record<string, unknown>[]>} */ (Array), required: true },
  /** The key of an item that holds its text. */
  itemTitle: { type: String, default: 'title' },
  /** The key of an item that identifies it, also each row's key. */
  itemValue: { type: String, default: 'value' },
};

/**
 * The props every component that lists items declares. A component spreads this into `defineProps` and writes its own props
 * beside it; it passes only the prop options it changes, such as a narrower `items` type or its own `itemTitle` or
 * `itemValue` default, through the overrides argument.
 *
 * @template {object} [O={}]
 * @param {O} [overrides] - The prop options a component replaces, merged over the shared props.
 * @returns {import('@/composables/useMerge.js').Merged<typeof itemsProps, O>} The options object to spread into defineProps.
 */
export const makeItemsProps = (overrides) =>
  /** @type {import('@/composables/useMerge.js').Merged<typeof itemsProps, O>} */ (merge(itemsProps, overrides));
