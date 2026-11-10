import { useMerge } from '@/composables/useMerge.js';

const { merge } = useMerge();

const variantProps = {
  /**
   * The treatment of the color. A component takes all of these and states its own default:
   * - `solid` fills with the contextual color and writes on-color text,
   * - `soft` fills with the contextual color at 14% and writes colored text,
   * - `outline` draws a 1px colored border with no fill and colored text,
   * - `ghost` has no fill and no border and writes colored text (a button takes the soft fill on hover)
   * - `plain` draws no box at all.
   */
  variant: {
    type: /** @type {import('vue').PropType<'solid' | 'soft' | 'outline' | 'ghost' | 'plain'>} */ (String),
    default: 'soft',
    validator: (/** @type {string} */ v) => ['solid', 'soft', 'outline', 'ghost', 'plain'].includes(v),
  },
};

/**
 * The `variant` prop every component that paints a treatment declares. A component takes the full set and passes only
 * its own `default` through the overrides argument.
 *
 * @template {object} [O={}]
 * @param {O} [overrides] - The prop options a component replaces, which is only its own `default`, merged over
 *   the shared `variant` prop.
 * @returns {import('@/composables/useMerge.js').Merged<typeof variantProps, O>} The options object to spread into defineProps.
 */
export const makeVariantProps = (overrides) =>
  /** @type {import('@/composables/useMerge.js').Merged<typeof variantProps, O>} */ (merge(variantProps, overrides));
