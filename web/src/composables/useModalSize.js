import { computed, toValue } from 'vue';

/**
 * Turns a modal's width and height limits into custom properties, so the phone sheet's own limits still win over them. A number or a string of digits is pixels; any other string is a CSS length.
 *
 * @param {{ maxWidth: import('vue').MaybeRefOrGetter<number | string | undefined>, maxHeight: import('vue').MaybeRefOrGetter<number | string | undefined> }} limits - The limits, unset for the stylesheet's default.
 * @returns {import('vue').ComputedRef<Record<string, string | undefined>>} The style that sets `--modal-max-width` and `--modal-max-height`.
 */
export const useModalSize = (limits) => {
  const toLength = (value) => {
    if (value == null) return undefined;

    return /^\d+(\.\d+)?$/.test(String(value)) ? `${value}px` : String(value);
  };

  return computed(() => ({
    '--modal-max-width': toLength(toValue(limits.maxWidth)),
    '--modal-max-height': toLength(toValue(limits.maxHeight)),
  }));
};
