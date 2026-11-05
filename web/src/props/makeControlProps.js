const controlProps = {
  /** Visible text above the control. */
  label: { type: String, default: '' },
  /** Help text under the control, shown while the control has no errors. */
  hint: { type: String, default: '' },
  /** One message or a list of messages; any message marks the control invalid. */
  errorMessages: { type: /** @type {import('vue').PropType<string | string[]>} */ ([String, Array]), default: '' },
  /** The line under the box that holds the hint or the errors: `false` always keeps it, `'auto'` shows it only while there is a message, `true` never renders it. */
  hideDetails: { type: /** @type {import('vue').PropType<boolean | 'auto'>} */ ([Boolean, String]), default: false },
  /** Whether the control is disabled. */
  disabled: { type: Boolean, default: false },
};

/**
 * The props every form control declares, followed by the component's own.
 *
 * @template {Record<string, unknown>} [T={}]
 * @param {T} [own] - The component's own props, merged after the shared ones.
 * @returns {typeof controlProps & T} The options object for `defineProps`.
 */
export const makeControlProps = (own) => ({ ...controlProps, .../** @type {T} */ (own) });
