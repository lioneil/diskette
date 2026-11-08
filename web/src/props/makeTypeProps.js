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
 * The `type` prop every component that paints a color declares, followed by the component's own.
 *
 * @template {Record<string, unknown>} [T={}]
 * @param {T} [own] - The component's own props, merged after the shared one.
 * @returns {typeof typeProps & T} The options object for `defineProps`.
 */
export const makeTypeProps = (own) => ({ ...typeProps, .../** @type {T} */ (own) });
