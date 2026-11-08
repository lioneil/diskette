const typeProps = {
  /**
   * The color a component paints, with the same meaning on every component that takes it: `primary`, `info`, `success`, `warning` or `error`.
   * No type is the neutral look: the text color and the default border.
   */
  type: {
    type: /** @type {import('vue').PropType<'primary' | 'info' | 'success' | 'warning' | 'error' | null>} */ (String),
    default: null,
    validator: (/** @type {string | null} */ v) =>
      v === null || ['primary', 'info', 'success', 'warning', 'error'].includes(v),
  },
};

/**
 * The `type` prop every component that paints a color declares. A component spreads this into `defineProps` and writes its own props after it.
 *
 * @returns {typeof typeProps} The options object to spread into defineProps.
 */
export const makeTypeProps = () => ({ ...typeProps });
