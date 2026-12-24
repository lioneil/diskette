import { ref } from 'vue';

// How many times a link to the address already open has been followed. Such a link changes no route, so this is what
// tells the page and the Pages sheet about it.
const revisits = ref(0);

/** Records that a link to the open address was followed. */
const revisit = () => {
  revisits.value++;
};

/**
 * The follows of a link to the wiki address that is already open.
 *
 * @returns {{
 *   revisits: import('vue').Ref<number>,
 *   revisit: () => void,
 * }} The count, which changes with each one, and the function that records one.
 */
export const useWikiRevisit = () => ({ revisits, revisit });
