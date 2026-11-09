const variantProps = {
  /**
   * The treatment of the color. A component accepts some of these and states its own default:
   * - `solid` fills with the type color and writes on-color text,
   * - `soft` fills with the type color at 14% and writes type-colored text,
   * - `outline` draws a 1px type-colored border with no fill and type-colored text,
   * - `ghost` has no fill and no border and writes type-colored text (a button takes the soft fill on hover)
   * - `plain` draws no box at all.
   */
  variant: {
    type: /** @type {import('vue').PropType<'solid' | 'soft' | 'outline' | 'ghost' | 'plain'>} */ (String),
    default: 'soft',
  },
};

/**
 * The `variant` prop every component that paints a treatment declares.
 *
 * @returns {typeof variantProps} The options object to spread into defineProps.
 */
export const makeVariantProps = () => ({ ...variantProps });
