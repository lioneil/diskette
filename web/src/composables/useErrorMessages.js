import { computed, useId } from 'vue';

/**
 * Names the error list of a control and collects its messages.
 *
 * @param {{ errorMessages: string | string[] }} props - The control's props.
 * @returns {{
 *   errorId: string,
 *   messages: import('vue').ComputedRef<string[]>,
 *   isInvalid: import('vue').ComputedRef<boolean>,
 * }} The id of the error list, its non-empty messages, and whether any message is set.
 */
export const useErrorMessages = (props) => {
  const errorId = useId();
  const messages = computed(() => [props.errorMessages].flat().filter((message) => message !== ''));
  const isInvalid = computed(() => messages.value.length > 0);

  return { errorId, messages, isInvalid };
};
