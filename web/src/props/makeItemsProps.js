const itemsProps = {
  /** The items to list, one row each. */
  items: { type: /** @type {import('vue').PropType<Record<string, unknown>[]>} */ (Array), required: true },
  /** The key of an item that holds its text. */
  itemTitle: { type: String, default: 'title' },
  /** The key of an item that identifies it, also each row's key. */
  itemValue: { type: String, default: 'value' },
};

/**
 * The props every component that lists items declares. A component spreads this into `defineProps` and writes its own props after it;
 * it overrides a default or the type of `items` by writing the key again after the spread.
 *
 * @returns {typeof itemsProps} The options object to spread into defineProps.
 */
export const makeItemsProps = () => ({ ...itemsProps });
