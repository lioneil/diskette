// The word being typed: an @ at the start of the text, after a space or after an opening bracket, so a path or an
// address opens nothing.
const TYPED = /(?:^|[\s([{])@([\p{L}\p{N}-]*)$/u;
// A mention as the server reads one: an @ that is no part of an address, then a handle.
const MENTION = /(?<![\p{L}\p{N}._@])@([a-z0-9][a-z0-9-]*)/gu;
const BLANK_LINE = /\n[ \t]*\n/;

// How many times the character at from repeats.
const runLength = (text, from) => {
  let to = from + 1;
  while (text[to] === text[from]) to++;
  return to - from;
};

// The index behind the run of the same character that closes the run of n at from, or -1 without one. A fence closes
// on a run at least as long, and a span on a run of its own length.
const closingEnd = (text, from, n) => {
  for (let at = from + n; at < text.length;) {
    if (text[at] !== text[from]) {
      at++;
      continue;
    }
    const m = runLength(text, at);
    if (n >= 3 ? m >= n : m === n) return at + m;
    at += m;
  }
  return -1;
};

const typedAfterAt = (before) => TYPED.exec(before)?.[1] ?? null;

// Whether the text ends inside code, walking its backtick and tilde runs as the server does. An unclosed fence is code,
// and so is an unclosed backtick until the paragraph ends, since its partner is typed last.
const isInCode = (before) => {
  for (let i = 0; i < before.length;) {
    const c = before[i];
    if (c !== '`' && c !== '~') {
      i++;
      continue;
    }
    const n = runLength(before, i);
    const isRead = n >= 3 || c === '`';
    const end = isRead ? closingEnd(before, i, n) : -1;
    if (end >= 0) {
      i = end;
      continue;
    }
    if (isRead && (n >= 3 || !BLANK_LINE.test(before.slice(i + n)))) return true;
    i += n;
  }
  return false;
};

const mentionsIn = (text, handles) => {
  const found = [];
  for (const match of text.matchAll(MENTION)) {
    const handle = match[1].replace(/-+$/, '');
    if (handles.includes(handle)) found.push({ from: match.index, to: match.index + 1 + handle.length });
  }
  return found;
};

/**
 * Provides the rules of a mention: what opens the list of the team, where the text is code, and which handles of a text
 * are on the team.
 *
 * @returns {{
 *   typedAfterAt: (before: string) => string | null,
 *   isInCode: (before: string) => boolean,
 *   mentionsIn: (text: string, handles: string[]) => { from: number, to: number }[],
 * }} The function that gives the letters typed between an @ and the end of the text before the cursor, or null when
 *   no mention is being typed, the function that tells whether that text ends inside code, and the function that gives
 *   the range of each `@handle` of a text whose handle is in handles, read as the server reads a mention. Code is not
 *   left out of those ranges, so a caller passes text without it.
 */
export const useMentions = () => {
  return { typedAfterAt, isInCode, mentionsIn };
};
