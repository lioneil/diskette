// A code span and an HTML tag bind tighter than an image, so a backtick or a < in the text would break it apart.
const SPECIAL = /[[\]\\`<]/g;
const ESCAPED = /\\([[\]\\`<])/g;

const escapeAlt = (alt) => alt.replace(SPECIAL, '\\$&');

const unescapeAlt = (text) => text.replace(ESCAPED, '$1');

/**
 * Provides the writing of an image's description between the brackets of its Markdown, and the reading of it back.
 *
 * @returns {{ escapeAlt: (alt: string) => string, unescapeAlt: (text: string) => string }} The function that writes a
 *   description as Markdown, and the one that reads a description the server wrote.
 */
export const useImageAlt = () => ({ escapeAlt, unescapeAlt });
