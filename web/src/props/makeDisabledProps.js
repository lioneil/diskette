import { usePropDefaults } from '@/composables/usePropDefaults.js';

const { applyDefaults } = usePropDefaults();

const disabledProps = {
  /** Whether the component is disabled. */
  disabled: { type: Boolean, default: false },
};

/**
 * The `disabled` prop, shared by every component that can be disabled: the form controls through `makeControlProps`,
 * and on its own a menu trigger, a nav row or a glyph button.
 *
 * @param {{ disabled?: boolean }} [defaults] - The default a component sets for `disabled`, by name.
 * @returns {typeof disabledProps} The options object to spread into defineProps.
 */
export const makeDisabledProps = (defaults) => applyDefaults(disabledProps, defaults);
