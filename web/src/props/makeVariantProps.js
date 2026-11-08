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
 * The `variant` prop every component that paints a treatment declares, followed by the component's own. A component that accepts fewer
 * variants, or defaults to another, declares its own `variant` key, which replaces this one.
 *
 * @template {Record<string, unknown>} [T={}]
 * @param {T} [own] - The component's own props, merged after the shared one.
 * @returns {typeof variantProps & T} The options object for `defineProps`.
 */
export const makeVariantProps = (own) => ({ ...variantProps, .../** @type {T} */ (own) });
