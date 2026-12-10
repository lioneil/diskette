import { usePropDefaults } from '@/composables/usePropDefaults.js';

const { applyDefaults } = usePropDefaults();

const wrapProps = {
  /** Whether children wrap onto further lines when they do not fit. */
  wrap: { type: Boolean, default: false },
};

/**
 * The `wrap` prop, shared by the layout containers and the button group.
 *
 * @param {{ wrap?: boolean }} [defaults] - The default a component sets for `wrap`, by name.
 * @returns {typeof wrapProps} The options object to spread into defineProps.
 */
export const makeWrapProps = (defaults) => applyDefaults(wrapProps, defaults);
