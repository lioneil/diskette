import { usePropDefaults } from '@/composables/usePropDefaults.js';

const { applyDefaults } = usePropDefaults();

const hintProps = {
  /** Help text under the control, shown while the control has no errors. */
  hint: { type: String, default: '' },
};

/**
 * The `hint` prop, help text under a control that describes it, shared by the form controls through
 * `makeControlProps` and on its own by a radio option and the details line.
 *
 * @param {{ hint?: string }} [defaults] - The default a component sets for `hint`, by name.
 * @returns {typeof hintProps} The options object to spread into defineProps.
 */
export const makeHintProps = (defaults) => applyDefaults(hintProps, defaults);
