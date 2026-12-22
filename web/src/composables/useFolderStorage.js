/**
 * Keeps what each project folder saves under one browser storage key, as a map from folder to entry.
 *
 * @param {string} key - The storage key.
 * @returns {{
 *   readFolder: (dir: string) => Record<string, unknown> | unknown[] | undefined,
 *   saveFolder: (dir: string | undefined, entry: unknown) => void,
 * }} A function that gives a folder's saved entry (undefined when storage holds nothing readable for it) and one that
 *   writes it, keeping the entries of other folders. Nothing is written while the folder is unknown.
 */
export const useFolderStorage = (key) => {
  /** Reads the saved map, empty when storage holds nothing readable. */
  const readAll = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? 'null');
      return saved && typeof saved === 'object' ? saved : {};
    } catch {
      return {};
    }
  };

  /** Gives the folder's saved entry. */
  const readFolder = (dir) => readAll()[dir];

  /** Writes the folder's entry and keeps the entries of other folders. */
  const saveFolder = (dir, entry) => {
    if (!dir) return;
    try {
      localStorage.setItem(key, JSON.stringify({ ...readAll(), [dir]: entry }));
    } catch {
      // storage may be full or blocked; the entry just is not remembered
    }
  };

  return { readFolder, saveFolder };
};
