import { getCurrentScope, onScopeDispose, ref } from 'vue';

// Whether a media query matches, kept up to date while the calling scope lives.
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
