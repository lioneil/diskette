import { usePropDefaults } from '@/composables/usePropDefaults.js';

const { applyDefaults } = usePropDefaults();

/** @typedef {'solid' | 'soft' | 'outline' | 'ghost' | 'plain'} Variant */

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
    type: /** @type {import('vue').PropType<Variant>} */ (String),
    default: 'soft',
    validator: (/** @type {string} */ v) => ['solid', 'soft', 'outline', 'ghost', 'plain'].includes(v),
  },
};

/**
 * The `variant` prop every component that paints a treatment declares. A component takes the full set and passes its
 * own default by name.
 *
 * @param {{ variant?: Variant }} [defaults] - The default a component sets for `variant`, by name.
 * @returns {typeof variantProps} The options object to spread into defineProps.
 */
export const makeVariantProps = (defaults) => applyDefaults(variantProps, defaults);
