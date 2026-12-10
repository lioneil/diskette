import { computed, ref } from 'vue';
import { PREFERENCES } from '@/preferences.js';

const KEY = PREFERENCES.theme;
const OLD_KEY = PREFERENCES.oldTheme;
const THEMES = ['light', 'dark', 'retro-light', 'retro-dark'];

/**
 * Reads the saved theme, moving a value from the old key to the current one.
 *
 * @returns {'system' | 'light' | 'dark' | 'retro-light' | 'retro-dark'} The saved theme, or system for any value it cannot read.
 */
const stored = () => {
  try {
    const saved = localStorage.getItem(KEY);
    if (THEMES.includes(saved)) return /** @type {'light' | 'dark' | 'retro-light' | 'retro-dark'} */ (saved);
    // The old key only ever held light or dark.
    const old = localStorage.getItem(OLD_KEY);
    if (old === 'light' || old === 'dark') {
      localStorage.setItem(KEY, old);
      localStorage.removeItem(OLD_KEY);
      return old;
    }
    return 'system';
  } catch {
    return 'system';
  }
};

// system, light, dark, retro-light or retro-dark. The page head applies a saved choice before the first paint; this
// keeps the attribute and the saved value in step afterwards.
/** @type {import('vue').Ref<'system' | 'light' | 'dark' | 'retro-light' | 'retro-dark'>} */
const theme = ref(stored());

const isRetro = computed(() => theme.value === 'retro-light' || theme.value === 'retro-dark');

const apply = (t) => {
  const root = document.documentElement;
  if (THEMES.includes(t)) root.dataset.theme = t;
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
 * Provides the theme: system, light, dark, retro-light or retro-dark. The page head applies a saved choice before the
 * first paint; this keeps the attribute and the saved value in step afterwards.
 *
 * @returns {{
 *   theme: import('vue').Ref<'system' | 'light' | 'dark' | 'retro-light' | 'retro-dark'>,
 *   setTheme: (t: 'system' | 'light' | 'dark' | 'retro-light' | 'retro-dark') => void,
 *   isRetro: import('vue').ComputedRef<boolean>,
 * }} The theme in use, the function that sets it, applies it to the page and saves it (system removes the saved
 *   choice), and whether a retro theme is in use.
 */
export const useTheme = () => {
  return { theme, setTheme, isRetro };
};
