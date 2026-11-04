import { getCurrentScope, onScopeDispose, ref } from 'vue';

/**
 * Provides whether a media query matches, kept up to date while the calling scope lives.
 *
 * @param {string} query - The media query to watch.
 * @returns {import('vue').Ref<boolean>} True while the query matches.
 */
export const useMediaQuery = (query) => {
  const list = window.matchMedia(query);
  const matches = ref(list.matches);
  const onChange = (e) => {
    matches.value = e.matches;
  };
  list.addEventListener('change', onChange);
  if (getCurrentScope()) onScopeDispose(() => list.removeEventListener('change', onChange));
  return matches;
};
