import { useMarkdownLinks } from '@/composables/useMarkdownLinks.js';

/**
 * Provides the images of one text of a ticket, its description or a comment, as the Markdown editor takes them.
 *
 * @param {object} props - The props of the description's editor or of a comment's.
 * @param {import('@/api/tickets.js').Detail} [props.ticket] - The ticket whose description is edited.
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

  return { resolve };
};
