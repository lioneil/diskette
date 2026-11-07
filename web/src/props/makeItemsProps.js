const itemsProps = {
  /** The items to list, one row each. */
  items: { type: /** @type {import('vue').PropType<Record<string, unknown>[]>} */ (Array), required: true },
  /** The key of an item that holds its text. */
  itemTitle: { type: String, default: 'title' },
  /** The key of an item that identifies it, also each row's key. */
  itemValue: { type: String, default: 'value' },
};

/**
 * The props every component that lists items declares, followed by the component's own. A component overrides a
 * default or the type of `items` by passing the key again in `own`.
 *
 * @template {Record<string, unknown>} [T={}]
 * @param {T} [own] - The component's own props, merged after the shared ones.
 * @returns {Omit<typeof itemsProps, keyof T> & T} The options object for `defineProps`.
 */
export const makeItemsProps = (own) => ({ ...itemsProps, .../** @type {T} */ (own) });
