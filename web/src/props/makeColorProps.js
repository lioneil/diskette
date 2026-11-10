import { useMerge } from '@/composables/useMerge.js';

const { merge } = useMerge();

const colorProps = {
  /**
   * The contextual color a component takes: `default` (neutral), `primary`, `info`, `success`, `warning` or `error`.
   */
  color: {
    type: /** @type {import('vue').PropType<'primary' | 'info' | 'success' | 'warning' | 'error' | 'default'>} */ (
      String
    ),
    default: 'default',
    validator: (/** @type {string} */ v) => ['primary', 'info', 'success', 'warning', 'error', 'default'].includes(v),
  },
};

/**
 * The `color` prop every component that paints a color declares. A component takes the full set and passes only its own
 * `default` through the overrides argument.
 *
 * @template {object} [O={}]
 * @param {O} [overrides] - The prop options a component replaces, which is only its own `default`, merged over
 *   the shared `color` prop.
 * @returns {import('@/composables/useMerge.js').Merged<typeof colorProps, O>} The options object to spread into defineProps.
 */
export const makeColorProps = (overrides) =>
  /** @type {import('@/composables/useMerge.js').Merged<typeof colorProps, O>} */ (merge(colorProps, overrides));
