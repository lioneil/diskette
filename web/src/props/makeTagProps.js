import { usePropDefaults } from '@/composables/usePropDefaults.js';

const { applyDefaults } = usePropDefaults();

const tagProps = {
  /** The element to render, such as `section`, `article` or `ul`. */
  tag: { type: String, default: 'div' },
};

/**
 * The `tag` prop, the element a component renders, shared by every component that renders a chosen element.
 *
 * @param {{ tag?: string }} [defaults] - The default a component sets for `tag`, by name.
 * @returns {typeof tagProps} The options object to spread into defineProps.
 */
export const makeTagProps = (defaults) => applyDefaults(tagProps, defaults);
