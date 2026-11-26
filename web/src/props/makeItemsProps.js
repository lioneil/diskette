import { usePropDefaults } from '@/composables/usePropDefaults.js';

const { applyDefaults } = usePropDefaults();

const itemsProps = {
  /** The items to list, one row each. */
  items: { type: /** @type {import('vue').PropType<Record<string, unknown>[]>} */ (Array), default: () => [] },
  /** The key of an item that holds its text. */
  itemTitle: { type: String, default: 'title' },
  /** The key of an item that identifies it, also each row's key. */
  itemValue: { type: String, default: 'value' },
};

/**
 * The props every component that lists items declares. A component spreads this into `defineProps` and writes its own props
 * beside it; it passes the defaults it changes by name: a plain string for `itemTitle` or `itemValue`, and for `items` a
 * function that returns a typed list, whose return type becomes the prop's type so the component narrows `items` to its
 * own item type.
 *
 * @template {Record<string, unknown>[] | null} [T=Record<string, unknown>[]]
 * @param {{ items?: () => T, itemTitle?: string, itemValue?: string }} [defaults] - The defaults a component sets, by prop name.
 * @returns {Omit<typeof itemsProps, 'items'> & { items: { type: import('vue').PropType<T>, default: () => T } }} The options object to spread into defineProps.
 */
export const makeItemsProps = (defaults) =>
  /** @type {Omit<typeof itemsProps, 'items'> & { items: { type: import('vue').PropType<T>, default: () => T } }} */ (
    applyDefaults(itemsProps, defaults)
  );
