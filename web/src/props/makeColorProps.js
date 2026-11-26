import { usePropDefaults } from '@/composables/usePropDefaults.js';

const { applyDefaults } = usePropDefaults();

/** @typedef {'primary' | 'info' | 'success' | 'warning' | 'error' | 'default'} Color */

const colorProps = {
  /**
   * The contextual color a component takes: `default` (neutral), `primary`, `info`, `success`, `warning` or `error`.
   */
  color: {
    type: /** @type {import('vue').PropType<Color>} */ (String),
    default: 'default',
    validator: (/** @type {string} */ v) => ['primary', 'info', 'success', 'warning', 'error', 'default'].includes(v),
  },
};

/**
 * The `color` prop every component that paints a color declares. A component takes the full set and passes its own
 * default by name.
 *
 * @param {{ color?: Color }} [defaults] - The default a component sets for `color`, by name.
 * @returns {typeof colorProps} The options object to spread into defineProps.
 */
export const makeColorProps = (defaults) => applyDefaults(colorProps, defaults);
