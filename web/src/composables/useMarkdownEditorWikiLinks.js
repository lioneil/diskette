import { computed, watch } from 'vue';
import { useMarkdownEditorParts } from '@/composables/useMarkdownEditorParts.js';
import { useMarkdownEditorSuggest } from '@/composables/useMarkdownEditorSuggest.js';
import { useTicketTitles } from '@/composables/useTicketTitles.js';
import { useWikiLinkSuggestions } from '@/composables/useWikiLinkSuggestions.js';
import { useWikiPages } from '@/composables/useWikiPages.js';

// The groups of the list, in the order their items are in.
const GROUPS = [
  { kind: 'page', title: 'Pages' },
  { kind: 'ticket', title: 'Tickets' },
];

// How many items of each kind there are, such as "3 pages and 1 ticket".
const counted = (items) =>
  GROUPS.map(({ kind }) => {
    const { length } = items.filter((item) => item.kind === kind);
    return length ? `${length} ${kind}${length === 1 ? '' : 's'}` : '';
  })
    .filter(Boolean)
    .join(' and ');

/**
 * Provides the list of pages and tickets that opens on [[ in the Markdown editor, on both tabs: its groups, its place
 * and its keys. The editor makes it from what it works on; the list itself calls with nothing and gets the editor's.
 *
 * @param {import('vue').ShallowRef<import('@tiptap/core').Editor | null>} [editor] - TipTap, once it is mounted.
 * @param {import('vue').ComputedRef<globalThis.HTMLElement | undefined>} [area] - The editor's root element.
 * @param {import('vue').Ref<string>} [tab] - The open tab: 'visual' or 'markdown'.
 * @param {() => boolean} [isReadonly] - Whether the text takes no typing.
 * @param {() => string} [path] - Gives the project-relative path of the file the text is in.
 * @param {() => boolean} [isHeldBack] - Whether another list is open, which keeps this one closed.
 * @returns {ReturnType<typeof useMarkdownEditorSuggest<import('@/composables/useWikiLinkSuggestions.js').Item>> & {
 *   groups: import('vue').ComputedRef<{
 *     kind: string,
 *     title: string,
 *     items: { item: import('@/composables/useWikiLinkSuggestions.js').Item, index: number }[],
 *   }[]>,
 * }} What a list that opens on typing provides, and the groups that have a match, each item with its index in the
 *   whole list.
 */
export const useMarkdownEditorWikiLinks = (editor, area, tab, isReadonly, path, isHeldBack) => {
  if (!editor) return useMarkdownEditorParts().wikiLinks;
  const { typedAfterBrackets, find, write } = useWikiLinkSuggestions();
  const { pages, state, load: loadPages } = useWikiPages();
  const { titles, load: loadTitles } = useTicketTitles();

  const tickets = () => titles.value ?? new Map();

  const read = (before) => {
    const word = typedAfterBrackets(before);
    return word === null ? null : { word, lead: 2 };
  };

  const suggestion = useMarkdownEditorSuggest(
    { editor, area, tab, isReadonly },
    {
      height: 264,
      mark: '[',
      closing: ']]',
      read,
      // A link holds no other link.
      isClosedIn: (marks) => marks.some((mark) => mark.type.name === 'link'),
      find: (word) => (isHeldBack() ? [] : find(word, pages.value, tickets(), path())),
      write: (item, place) => write(item, pages.value, titles.value, path(), place),
      say: counted,
    },
  );

  // Both lists are asked for only once they are wanted, and one that failed is asked for again the next time.
  watch(suggestion.isTyping, (isTyping) => {
    if (!isTyping) return;
    if (state.value !== 'ready' && state.value !== 'empty') loadPages();
    if (!titles.value) loadTitles();
  });

  const groups = computed(() => {
    const rows = suggestion.items.value.map((item, index) => ({ item, index }));
    return GROUPS.map((group) => ({ ...group, items: rows.filter(({ item }) => item.kind === group.kind) })).filter(
      (group) => group.items.length,
    );
  });

  return { ...suggestion, groups };
};
