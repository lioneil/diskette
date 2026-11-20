const VOWELS = ['a', 'e', 'i', 'o', 'u'];
const article = (word) => (VOWELS.includes(word[0]) ? 'an' : 'a');

const SAID = {
  type: (code, key) => `${code} is now ${article(key)} ${key}`,
  priority: (code, key) => `${code} priority set to ${key}`,
  assignee: (code, key) => (key ? `${code} assigned to ${key}` : `${code} unassigned`),
  sprint: (code, key) => (key ? `${code} added to ${key}` : `${code} taken out of its sprint`),
  parent: (code, key) => (key ? `${code} parent set to ${key}` : `${code} has no parent`),
};

/**
 * Provides the texts that confirm a saved single-choice field, one per field, with the article for a type and the
 * empty key's wording for an unset choice.
 *
 * @returns {{
 *   said: (field: 'type' | 'priority' | 'assignee' | 'sprint' | 'parent', code: string, key: string) => string,
 * }} The function that returns the confirmation for a field saved with the key, such as 'ABC-0001 is now an epic'.
 */
export const useFieldSaid = () => ({ said: (field, code, key) => SAID[field](code, key) });
