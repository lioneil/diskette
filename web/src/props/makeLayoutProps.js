const layoutProps = {
  /** The element to render, such as `section`, `nav` or `ul`. */
  tag: { type: String, default: 'div' },
  /** The space between children, on the size scale. */
  gap: {
    type: /** @type {import('vue').PropType<'none' | 'x-small' | 'small' | 'default' | 'large' | 'x-large'>} */ (
      String
    ),
    default: 'default',
  },
};

/**
 * The props every layout primitive declares. A component spreads this into `defineProps` and writes its own props after it.
 *
 * @returns {typeof layoutProps} The options object to spread into defineProps.
 */
export const makeLayoutProps = () => ({ ...layoutProps });
