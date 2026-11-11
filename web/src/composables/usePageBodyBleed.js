import { computed, toValue } from 'vue';

/**
 * Splits a bleed of one or two lengths into the block and inline distances the page body's styles read.
 *
 * @param {import('vue').MaybeRefOrGetter<string>} bleed - The block distance, then the inline distance; one length
 *   gives both.
 * @returns {import('vue').ComputedRef<{ block: string, inline: string }>} The two distances.
 */
export const usePageBodyBleed = (bleed) =>
  computed(() => {
    const [block, inline = block] = toValue(bleed).trim().split(/\s+/);
    return { block, inline };
  });
