import { usePropDefaults } from '@/composables/usePropDefaults.js';

const { applyDefaults } = usePropDefaults();

/** @typedef {'none' | 'x-small' | 'icon-x-small' | 'control' | 'small' | 'button' | 'float' | 'default' | 'dialog' | 'x-large' | 'pill'} Rounded */

const roundedProps = {
  /** The corner radius, on the radius token scale. */
  rounded: { type: /** @type {import('vue').PropType<Rounded>} */ (String), default: 'none' },
};

/**
 * The `rounded` prop, shared by every component that sets its corner radius from the radius token scale.
 *
 * @param {{ rounded?: Rounded }} [defaults] - The default a component sets for `rounded`, by name.
 * @returns {typeof roundedProps} The options object to spread into defineProps.
 */
export const makeRoundedProps = (defaults) => applyDefaults(roundedProps, defaults);
