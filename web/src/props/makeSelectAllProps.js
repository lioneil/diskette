import { usePropDefaults } from '@/composables/usePropDefaults.js';

const { applyDefaults } = usePropDefaults();

const selectAllProps = {
  /** Whether a checkbox menu with no search field also opens with a Select all row. A searchable one always does. */
  selectAll: { type: Boolean, default: false },
};

/**
 * The `selectAll` prop, which gives a menu without a search field its Select all row. A component spreads this into
 * `defineProps`.
 *
 * @param {{ selectAll?: boolean }} [defaults] - The default a component sets for the prop, by name.
 * @returns {typeof selectAllProps} The options object to spread into defineProps.
 */
export const makeSelectAllProps = (defaults) => applyDefaults(selectAllProps, defaults);
