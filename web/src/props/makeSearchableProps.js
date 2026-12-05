import { usePropDefaults } from '@/composables/usePropDefaults.js';

const { applyDefaults } = usePropDefaults();

const searchableProps = {
  /** Whether the menu shows a search field above its list. */
  searchable: { type: Boolean, default: false },
  /** The search field's accessible name, such as `Search assignees`. */
  searchAriaLabel: { type: String, default: '' },
};

/**
 * The `searchable` and `searchAriaLabel` props, which turn on a search field above a component's list and name it. A
 * component spreads this into `defineProps` and passes the name it sets by prop name.
 *
 * @param {{ searchable?: boolean, searchAriaLabel?: string }} [defaults] - The default a component sets for each prop, by name.
 * @returns {typeof searchableProps} The options object to spread into defineProps.
 */
export const makeSearchableProps = (defaults) => applyDefaults(searchableProps, defaults);
