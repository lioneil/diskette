import { computed, ref, toValue } from 'vue';
import { useMarkdownLinks } from '@/composables/useMarkdownLinks.js';

/**
 * The cover image of a ticket's card: the first image in its body, resolved against the ticket file as the drawer
 * resolves it. An image that fails to load leaves the card.
 *
 * @param {import('vue').MaybeRefOrGetter<{ cover?: string, path?: string }>} ticket - The ticket the card shows.
 * @returns {{
 *   cover: import('vue').ComputedRef<string>,
 *   onError: () => void,
 * }} The URL of the cover, empty when the card has none, and the handler for an image that fails to load.
 */
export const useTicketCover = (ticket) => {
  const { imageSource } = useMarkdownLinks();
  const failed = ref('');

  const cover = computed(() => {
    const { cover: written, path = '' } = toValue(ticket);
    if (!written) return '';
    // The tickets root is the ticket file's path without its column, code and file name.
    const root = path.split('/').slice(0, -3).join('/');
    const src = imageSource(written, path, root);
    return src === failed.value ? '' : src;
  });

  const onError = () => {
    failed.value = cover.value;
  };

  return { cover, onError };
};
