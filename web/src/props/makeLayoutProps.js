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
 * The props every layout primitive declares, followed by the component's own.
 *
 * @template {Record<string, unknown>} [T={}]
 * @param {T} [own] - The component's own props, merged after the shared ones.
 * @returns {typeof layoutProps & T} The options object for `defineProps`.
 */
export const makeLayoutProps = (own) => ({ ...layoutProps, .../** @type {T} */ (own) });
