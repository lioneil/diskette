import { ref } from 'vue';
import { PREFERENCES } from '@/preferences.js';

const KEY = PREFERENCES.recent;
const MAX = 6;

function stored() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(list) ? list.filter((c) => typeof c === 'string').slice(0, MAX) : [];
  } catch {
    return [];
  }
}

// The tickets opened most recently, newest first, kept in this browser.
const recent = ref(stored());

function remember(code) {
  recent.value = [code, ...recent.value.filter((c) => c !== code)].slice(0, MAX);
  try {
    localStorage.setItem(KEY, JSON.stringify(recent.value));
  } catch {
    // storage may be blocked; the list lasts until the page closes
  }
}

export function useRecent() {
  return { recent, remember };
}
