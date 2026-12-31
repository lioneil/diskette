import { inject, provide } from 'vue';

const KEY = Symbol('markdown-editor-parts');

/**
 * What the Markdown editor shares with its toolbar, tabs, link box and the lists that open on typing.
 *
 * @typedef {object} MarkdownEditorParts
 * @property {import('vue').ShallowRef<import('@tiptap/core').Editor | null>} editor - TipTap, once it is mounted.
 * @property {import('vue').Ref<string>} tab - The open tab: 'visual' or 'markdown'.
 * @property {(name: string, refocus?: boolean) => Promise<void>} setTab - Switches tab and, unless refocus is false,
 *   puts the cursor in the text that opens.
 * @property {() => boolean} isReadonly - Whether the text takes no typing.
 * @property {ReturnType<typeof import('@/composables/useMarkdownEditorLink.js').useMarkdownEditorLink>} link - The
 *   link box.
 * @property {ReturnType<typeof import('@/composables/useMarkdownEditorImage.js').useMarkdownEditorImage>} image - The
 *   selected image.
 * @property {ReturnType<typeof import('@/composables/useMarkdownEditorImages.js').useMarkdownEditorImages>} images -
 *   The adding of images.
 * @property {ReturnType<typeof import('@/composables/useMarkdownEditorMentions.js').useMarkdownEditorMentions>}
 *   mentions - The list of the team that opens on `@`.
 * @property {ReturnType<typeof import('@/composables/useMarkdownEditorWikiLinks.js').useMarkdownEditorWikiLinks>}
 *   wikiLinks - The list of pages and tickets that opens on `[[`.
 */

/**
 * Shares the Markdown editor's state with its parts. Given the state, it provides it to the components below; called
 * with none, it returns the one the enclosing editor provided.
 *
 * @param {MarkdownEditorParts} [parts] - What to provide.
 * @returns {MarkdownEditorParts} The editor's shared state.
 */
export const useMarkdownEditorParts = (parts) => {
  if (parts) {
    provide(KEY, parts);

    return parts;
  }

  return /** @type {MarkdownEditorParts} */ (inject(KEY));
};
