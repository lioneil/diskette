import { ref } from 'vue';
import { PREFERENCES } from '@/preferences.js';

const KEY = PREFERENCES.theme;
const OLD_KEY = PREFERENCES.oldTheme;

const stored = () => {
  try {
    let t = localStorage.getItem(KEY);
    if (t !== 'light' && t !== 'dark') {
      t = localStorage.getItem(OLD_KEY);
      if (t === 'light' || t === 'dark') {
        localStorage.setItem(KEY, t);
        localStorage.removeItem(OLD_KEY);
      }
    }
    return t === 'light' || t === 'dark' ? t : 'system';
  } catch {
    return 'system';
  }
};

// system, light or dark. The page head applies a saved choice before the first paint; this keeps
// the attribute and the saved value in step afterwards.
const theme = ref(stored());

const apply = (t) => {
  const root = document.documentElement;
  if (t === 'light' || t === 'dark') root.dataset.theme = t;
  else delete root.dataset.theme;
};

const setTheme = (t) => {
  theme.value = t;
  apply(t);
  try {
    if (t === 'system') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, t);
  } catch {
    // storage may be blocked; the choice lasts until the page closes
  }
};

apply(theme.value);

/**
 * Provides the theme, system, light or dark. The page head applies a saved choice before the first paint; this keeps
 * the attribute and the saved value in step afterwards.
 *
 * @returns {{
 *   theme: import('vue').Ref<string>,
 *   setTheme: (t: 'system' | 'light' | 'dark') => void,
 * }} The theme in use, and the function that sets it, applies it to the page and saves it (system removes the saved
 *   choice).
 */
export const useTheme = () => {
  return { theme, setTheme };
};
