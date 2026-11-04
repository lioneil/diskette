import { ref } from 'vue';
import { PREFERENCES } from '@/preferences.js';

const KEY = PREFERENCES.recent;
const MAX = 6;

const stored = () => {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(list) ? list.filter((c) => typeof c === 'string').slice(0, MAX) : [];
  } catch {
    return [];
  }
};

// The tickets opened most recently, newest first, kept in this browser.
const recent = ref(stored());

const remember = (code) => {
  recent.value = [code, ...recent.value.filter((c) => c !== code)].slice(0, MAX);
  try {
    localStorage.setItem(KEY, JSON.stringify(recent.value));
  } catch {
    // storage may be blocked; the list lasts until the page closes
  }
};

/**
 * Provides the tickets opened most recently, newest first, kept in this browser.
 *
 * @returns {{
 *   recent: import('vue').Ref<string[]>,
 *   remember: (code: string) => void,
 * }} The codes of the recent tickets, and the function that puts a code first, drops the oldest past six and saves the
 *   list.
 */
export const useRecent = () => {
  return { recent, remember };
};
