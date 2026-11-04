import { nextTick, ref } from 'vue';

// What a screen reader is told next: the live region in the app reads message whenever it changes.
const message = ref('');

// Sets the message, clearing it first so the same words are read again.
const announce = async (text) => {
  message.value = '';
  await nextTick();
  message.value = text;
};

/**
 * Provides what a screen reader is told next, which the live region in the app reads whenever it changes.
 *
 * @returns {{
 *   message: import('vue').Ref<string>,
 *   announce: (text: string) => Promise<void>,
 * }} The message the live region reads, and the function that sets it, clearing it first so the same words are read
 *   again.
 */
export const useAnnounce = () => {
  return { message, announce };
};
