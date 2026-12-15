import { computed, toValue } from 'vue';
import { usePlatform } from '@/composables/usePlatform.js';

/**
 * Provides a shortcut's tokens as an `aria-keyshortcuts` value: the tokens joined with `+`, with `Mod` written `Meta`
 * on an Apple platform and `Control` elsewhere.
 *
 * @param {import('vue').MaybeRefOrGetter<string[] | undefined>} keys - The tokens of the shortcut, such as `['Mod', ',']`.
 * @returns {{ keyShortcuts: import('vue').ComputedRef<string | undefined> }} The value, or `undefined` with no tokens.
 */
export const useKeyShortcuts = (keys) => {
  const { isMac } = usePlatform();
  const mod = isMac ? 'Meta' : 'Control';
  const keyShortcuts = computed(() =>
    toValue(keys)
      ?.map((token) => (token === 'Mod' ? mod : token))
      .join('+'),
  );
  return { keyShortcuts };
};
