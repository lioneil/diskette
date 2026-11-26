const tagProps = {
  /** The element to render, such as `section`, `article` or `ul`. */
  tag: { type: String, default: 'div' },
};

/**
 * The `tag` prop, shared by every component that renders a chosen element. A component spreads this into `defineProps`.
 *
 * @returns {typeof tagProps} The options object to spread into defineProps.
 */
export const makeTagProps = () => ({ ...tagProps });
