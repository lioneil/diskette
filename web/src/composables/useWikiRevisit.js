import { ref } from 'vue';

// How many times a link to the address already open, or to a heading of the open page, has been followed. The first
// changes no route and the second no path, so this is what tells the page and the Pages sheet about them.
const revisits = ref(0);

/** Records that a link to the open address, or to a heading of the open page, was followed. */
const revisit = () => {
  revisits.value++;
};

/**
 * The follows of a link that stays on the wiki page that is open.
 *
 * @returns {{
 *   revisits: import('vue').Ref<number>,
 *   revisit: () => void,
 * }} The count, which changes with each one, and the function that records one.
 */
export const useWikiRevisit = () => ({ revisits, revisit });
