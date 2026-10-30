import { nextTick, ref } from 'vue';

// What a screen reader is told next: the live region in the app reads message whenever it changes.
const message = ref('');

// Sets the message, clearing it first so the same words are read again.
async function announce(text) {
  message.value = '';
  await nextTick();
  message.value = text;
}

export function useAnnounce() {
  return { message, announce };
}
