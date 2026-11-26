import { usePropDefaults } from '@/composables/usePropDefaults.js';
import { makeDisabledProps } from '@/props/makeDisabledProps.js';
import { makeHintProps } from '@/props/makeHintProps.js';

const { applyDefaults } = usePropDefaults();

const controlProps = {
  /** Visible text above the control. */
  label: { type: String, default: '' },
  /** One message or a list of messages; any message marks the control invalid. */
  errorMessages: { type: /** @type {import('vue').PropType<string | string[]>} */ ([String, Array]), default: '' },
  /** The line under the box that holds the hint or the errors: `false` always keeps it, `'auto'` shows it only while there is a message, `true` never renders it. */
  hideDetails: { type: /** @type {import('vue').PropType<boolean | 'auto'>} */ ([Boolean, String]), default: false },
};

/**
 * The family factory of the form controls, made of `label`, `errorMessages` and `hideDetails` with `makeHintProps` and
 * `makeDisabledProps`. `label` is a form control's visible name. A component that draws only `disabled` or `hint`
 * spreads that factory alone. A component spreads the result into `defineProps` and writes its own props after it.
 *
 * @param {{ label?: string, hint?: string, errorMessages?: string | string[], hideDetails?: boolean | 'auto', disabled?: boolean }} [defaults] - The defaults a component sets, by prop name.
 * @returns {typeof controlProps & ReturnType<typeof makeDisabledProps> & ReturnType<typeof makeHintProps>} The options object to spread into defineProps.
 */
export const makeControlProps = (defaults) => ({
  ...applyDefaults(controlProps, defaults),
  ...makeDisabledProps(defaults),
  ...makeHintProps(defaults),
});
