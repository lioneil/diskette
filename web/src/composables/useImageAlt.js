// A code span and an HTML tag bind tighter than an image, so a backtick or a < in the text would break it apart.
const SPECIAL = /[[\]\\`<]/g;

const escapeAlt = (alt) => alt.replace(SPECIAL, '\\$&');

/**
 * Provides the writing of an image's description between the brackets of its Markdown.
 *
 * @returns {{ escapeAlt: (alt: string) => string }} The function that writes a description as Markdown.
 */
export const useImageAlt = () => ({ escapeAlt });
