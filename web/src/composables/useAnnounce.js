import { nextTick, ref } from 'vue';

// What a screen reader is told next: the live region in the app reads message whenever it changes.
const message = ref('');

// Sets the message, clearing it first so the same words are read again.
const announce = async (text) => {
  message.value = '';
  await nextTick();
  message.value = text;
};

export const useAnnounce = () => {
  return { message, announce };
};
