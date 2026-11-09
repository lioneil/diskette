const typeProps = {
  /**
   * The contextual color a component takes: `primary`, `info`, `success`, `warning` or `error`.
   */
  type: {
    type: /** @type {import('vue').PropType<'primary' | 'info' | 'success' | 'warning' | 'error' | 'default'>} */ (String),
    default: 'default',
    validator: (/** @type {string} */ v) =>
      ['primary', 'info', 'success', 'warning', 'error', 'default'].includes(v),
  },
};

/**
 * The `type` prop every component that paints a color declares.
 *
 * @returns {typeof typeProps} The options object to spread into defineProps.
 */
export const makeTypeProps = () => ({ ...typeProps });
