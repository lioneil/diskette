/**
 * Provides the split of a text around a search, so the matches can be marked.
 *
 * @returns {{
 *   parts: (text: string, q: string) => Array<{ text: string, mark?: boolean }>,
 * }} The function that splits text around each occurrence of the search text q, ignoring case.
 */
export const useTextMatches = () => {
  const parts = (text, q) => {
    if (!q) return [{ text }];
    const low = text.toLowerCase();
    const find = q.toLowerCase();
    const out = [];
    let pos = 0;
    for (let at = low.indexOf(find); at >= 0; at = low.indexOf(find, pos)) {
      if (at > pos) out.push({ text: text.slice(pos, at) });
      out.push({ text: text.slice(at, at + find.length), mark: true });
      pos = at + find.length;
    }
    if (pos < text.length) out.push({ text: text.slice(pos) });
    return out;
  };

  return { parts };
};
