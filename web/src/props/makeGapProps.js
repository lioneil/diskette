import { usePropDefaults } from '@/composables/usePropDefaults.js';

const { applyDefaults } = usePropDefaults();

/** @typedef {'none' | 'xx-small' | 'x-small' | 'small' | 'default' | 'large' | 'x-large'} Gap */

const gapProps = {
  /** The space between children, on the size scale. */
  gap: {
    type: /** @type {import('vue').PropType<Gap>} */ (String),
    default: 'default',
  },
};

/**
 * The `gap` prop, the space between a component's children on the size scale, shared by every component that spaces
 * its children.
 *
 * @param {{ gap?: Gap }} [defaults] - The default a component sets for `gap`, by name.
 * @returns {typeof gapProps} The options object to spread into defineProps.
 */
export const makeGapProps = (defaults) => applyDefaults(gapProps, defaults);
