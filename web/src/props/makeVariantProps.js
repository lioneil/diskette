const variantProps = {
  /**
   * The treatment of the color, with the same meaning on every component that takes it. A component accepts some of these and states its own default:
   * `solid` fills with the type color and writes on-color text, `soft` fills with the type color at 14% and writes type-colored text,
   * `outline` draws a 1px type-colored border with no fill and type-colored text, `ghost` has no fill and no border and writes type-colored text
   * (a button takes the soft fill on hover), and `plain` draws no box at all. A container that holds content, such as a sheet or a banner, keeps
   * the content's text color for every variant but `solid`; a control colors its own label.
   */
  variant: {
    type: /** @type {import('vue').PropType<'solid' | 'soft' | 'outline' | 'ghost' | 'plain'>} */ (String),
    default: 'soft',
  },
};

/**
 * The `variant` prop every component that paints a treatment declares. A component spreads this into `defineProps` and writes its own props
 * after it. A component that accepts fewer variants, or defaults to another, writes its own `variant` key after the spread, which replaces this one.
 *
 * @returns {typeof variantProps} The options object to spread into defineProps.
 */
export const makeVariantProps = () => ({ ...variantProps });
