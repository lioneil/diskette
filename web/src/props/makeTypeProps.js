import { useMerge } from '@/composables/useMerge.js';

const { merge } = useMerge();

const typeProps = {
  /**
   * The contextual color a component takes: `default` (neutral), `primary`, `info`, `success`, `warning` or `error`.
   */
  type: {
    type: /** @type {import('vue').PropType<'primary' | 'info' | 'success' | 'warning' | 'error' | 'default'>} */ (
      String
    ),
    default: 'default',
    validator: (/** @type {string} */ v) => ['primary', 'info', 'success', 'warning', 'error', 'default'].includes(v),
  },
};

/**
 * The `type` prop every component that paints a color declares. A component takes the full set and passes only its own
 * `default` through the overrides argument.
 *
 * @template {object} [O={}]
 * @param {O} [overrides] - The prop options a component replaces, which is only its own `default`, merged over
 *   the shared `type` prop.
 * @returns {import('@/composables/useMerge.js').Merged<typeof typeProps, O>} The options object to spread into defineProps.
 */
export const makeTypeProps = (overrides) =>
  /** @type {import('@/composables/useMerge.js').Merged<typeof typeProps, O>} */ (merge(typeProps, overrides));
