import { ref } from 'vue';

const KEY = 'dk-theme';

function stored() {
  try {
    const t = localStorage.getItem(KEY);
    return t === 'light' || t === 'dark' ? t : 'system';
  } catch {
    return 'system';
  }
}

// system, light or dark. The page head applies a saved choice before the first paint; this keeps
// the attribute and the saved value in step afterwards.
const theme = ref(stored());

function apply(t) {
  const root = document.documentElement;
  if (t === 'light' || t === 'dark') root.dataset.theme = t;
  else delete root.dataset.theme;
}

function setTheme(t) {
  theme.value = t;
  apply(t);
  try {
    if (t === 'system') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, t);
  } catch {
    // storage may be blocked; the choice lasts until the page closes
  }
}

apply(theme.value);

export function useTheme() {
  return { theme, setTheme };
}
