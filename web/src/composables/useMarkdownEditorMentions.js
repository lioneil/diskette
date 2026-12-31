import { watch } from 'vue';
import { useMarkdownEditorParts } from '@/composables/useMarkdownEditorParts.js';
import { useMarkdownEditorSuggest } from '@/composables/useMarkdownEditorSuggest.js';
import { useMentions } from '@/composables/useMentions.js';
import { useMeta } from '@/composables/useMeta.js';

/**
 * The command the editor kit adds to color the mentions. TipTap's own types do not know it.
 *
 * @typedef {object} MentionCommands
 * @property {() => boolean} paintMentions - Colors the mentions again, for a team that changed.
 */

/**
 * Provides the list of the team that opens on @ in the Markdown editor, on both tabs: its members, its place and its
 * keys. The editor makes it from what it works on; the list itself calls with nothing and gets the editor's.
 *
 * @param {import('vue').ShallowRef<import('@tiptap/core').Editor | null>} [editor] - TipTap, once it is mounted.
 * @param {import('vue').ComputedRef<globalThis.HTMLElement | undefined>} [area] - The editor's root element.
 * @param {import('vue').Ref<string>} [tab] - The open tab: 'visual' or 'markdown'.
 * @param {() => boolean} [isReadonly] - Whether the text takes no typing.
 * @returns {{
 *   id: string,
 *   isOpen: import('vue').ComputedRef<boolean>,
 *   members: import('vue').ComputedRef<{ code: string, handle: string, name: string, isAgent: boolean }[]>,
 *   word: import('vue').ComputedRef<string>,
 *   selected: import('vue').Ref<number>,
 *   position: import('vue').Ref<Record<string, string>>,
 *   select: (i: number) => void,
 *   pick: (i: number) => void,
 *   close: () => void,
 *   onKeydown: (e: globalThis.KeyboardEvent) => boolean,
 *   handles: () => string[],
 * }} The list's id, whether it is open, the members that match, the letters typed after @ in lower case, the index of
 *   the highlighted member, the list's place as a style, the function that highlights an index, the function that
 *   replaces what was typed with the handle of the member at an index, the function that closes the list, the keydown
 *   handler, which tells whether the list took the key, and the function that gives the team's handles.
 */
export const useMarkdownEditorMentions = (editor, area, tab, isReadonly) => {
  if (!editor) return useMarkdownEditorParts().mentions;
  const { typedAfterAt } = useMentions();
  const { meta } = useMeta();

  const team = () => meta.value?.team ?? [];
  const handles = () => team().map((member) => member.handle);

  const read = (before) => {
    const word = typedAfterAt(before);
    return word === null ? null : { word, lead: 1 };
  };

  const find = (word) =>
    team()
      .filter((m) => m.handle.includes(word) || (m.name || m.handle).toLowerCase().includes(word))
      .map((m) => ({ code: m.handle, handle: m.handle, name: m.name || m.handle, isAgent: m.kind === 'agent' }));

  const { id, isOpen, items, word, selected, position, select, pick, close, onKeydown } = useMarkdownEditorSuggest(
    { editor, area, tab, isReadonly },
    {
      height: 232,
      mark: '@',
      read,
      find,
      write: (member) => ({ text: `@${member.handle} ` }),
      say: ({ length }) => (length ? `${length} team ${length === 1 ? 'member' : 'members'}` : ''),
    },
  );

  watch(
    () => handles().join(),
    () => {
      const commands = /** @type {MentionCommands | undefined} */ (/** @type {unknown} */ (editor.value?.commands));
      commands?.paintMentions();
    },
  );

  return { id, isOpen, members: items, word, selected, position, select, pick, close, onKeydown, handles };
};
