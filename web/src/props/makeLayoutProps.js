import { makeGapProps } from '@/props/makeGapProps.js';
import { makeTagProps } from '@/props/makeTagProps.js';

/**
 * The family factory of `Flex`, `Grid` and `List`, made of `makeTagProps` and `makeGapProps`. It passes `defaults` to
 * both, and a component spreads the result into `defineProps` and writes its own props after it.
 *
 * @param {{ tag?: string, gap?: import('@/props/makeGapProps.js').Gap }} [defaults] - The defaults a component sets, by prop name.
 * @returns {ReturnType<typeof makeTagProps> & ReturnType<typeof makeGapProps>} The options object to spread into defineProps.
 */
export const makeLayoutProps = (defaults) => ({ ...makeTagProps(defaults), ...makeGapProps(defaults) });
