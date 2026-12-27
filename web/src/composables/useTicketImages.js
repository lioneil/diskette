import { attachImage, removeImage } from '@/api/images.js';
import { useImageAlt } from '@/composables/useImageAlt.js';
import { useMarkdownLinks } from '@/composables/useMarkdownLinks.js';

/**
 * Provides the images of one text of a ticket, its description or a comment, as the Markdown editor takes them.
 *
 * @param {object} props - The props of the description's editor or of a comment's.
 * @param {import('@/api/tickets.js').Detail} [props.ticket] - The ticket whose description is edited.
 * @param {string} [props.code] - The code of the ticket a comment belongs to.
 * @param {import('@/api/tickets.js').Comment | null} [props.comment] - The comment being edited, or null for a new one.
 * @param {string} [props.ticketPath] - The ticket file's path, for a new comment.
 * @param {string} props.root - The tickets root.
 * @returns {import('@/composables/useMarkdownEditorImages.js').EditorImages} The editor's images.
 */
export const useTicketImages = (props) => {
  const { imageSource } = useMarkdownLinks();
  // A new comment has no file yet, so its sources resolve from the folder the file will be in.
  const path = () =>
    props.ticket?.path ?? props.comment?.path ?? (props.ticketPath ?? '').replace(/[^/]*$/, 'comments/new.md');
  const resolve = (src) => imageSource(src, path(), props.root);
  const code = () => props.ticket?.code ?? props.code;
  const { unescapeAlt } = useImageAlt();

  // Adds a file to the ticket and gives the source and description that show it from this text.
  const send = async (file, name) => {
    const isDescription = !!props.ticket;
    const image = await attachImage(code(), name, file);
    const markdown = isDescription ? image.markdown : image.comment_markdown;
    const end = markdown.lastIndexOf('](');
    return { name: image.name, src: markdown.slice(end + 2, -1), alt: unescapeAlt(markdown.slice(2, end)) };
  };

  return { code, resolve, send, remove: removeImage };
};
