import { makeTagProps } from '@/props/makeTagProps.js';

const layoutProps = {
  /** The space between children, on the size scale. */
  gap: {
    type: /** @type {import('vue').PropType<'none' | 'x-small' | 'small' | 'default' | 'large' | 'x-large'>} */ (
      String
    ),
    default: 'default',
  },
};

/**
 * The props every layout primitive declares. A component spreads this into `defineProps` and writes its own props after it.
 *
 * @returns {ReturnType<typeof makeTagProps> & typeof layoutProps} The options object to spread into defineProps.
 */
export const makeLayoutProps = () => ({ ...makeTagProps(), ...layoutProps });
