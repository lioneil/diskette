import { computed, nextTick, onScopeDispose, shallowRef, useId, watch } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useListNavigation } from '@/composables/useListNavigation.js';
import { useMarkdownEditorSuggestPlace } from '@/composables/useMarkdownEditorSuggestPlace.js';
import { useMentions } from '@/composables/useMentions.js';

const ATTRIBUTES = ['aria-controls', 'aria-activedescendant'];

// Where the character at `at` of value is in next, or null when it was deleted.
const movedAt = (at, value, next) => {
  let start = 0;
  while (start < value.length && value[start] === next[start]) start++;
  if (at < start) return at;
  let end = 0;
  const most = Math.min(value.length, next.length) - start;
  while (end < most && value.at(-1 - end) === next.at(-1 - end)) end++;
  return at >= value.length - end ? at + next.length - value.length : null;
};

// The text of an inline atom, one character long so that the text keeps the block's offsets.
const leafText = (node) => (node.type.name === 'hardBreak' ? '\n' : '\uFFFC');

/**
 * The commands the editor kit adds for a list that opens on typing. TipTap's own types do not know them.
 *
 * @typedef {object} SuggestionCommands
 * @property {(range: { from: number, to: number }, text: string, href?: string) => boolean} insertSuggestion -
 *   Replaces the range with the text, a link to href when it is given, as a step of its own in the undo history.
 * @property {() => boolean} endSuggestionStep - Keeps what is typed next out of that step.
 */

/**
 * What the editor kit keeps for mentions, loaded with TipTap.
 *
 * @typedef {object} MentionStorage
 * @property {(transaction: import('@tiptap/pm/state').Transaction) => string | null} typedText - The text a change
 *   typed at the cursor, empty for a deletion there, or null for a change that is not typing.
 */

/**
 * The editor's commands, typed with the ones for a list that opens on typing.
 *
 * @param {import('@tiptap/core').Editor} editor - TipTap.
 * @returns {SuggestionCommands} The commands.
 */
const suggestionCommands = (editor) => /** @type {SuggestionCommands} */ (/** @type {unknown} */ (editor.commands));

/**
 * What one list says about itself: what opens it, what it holds and what a pick of it writes.
 *
 * @template {{ code: string }} Item
 * @typedef {object} Suggestion
 * @property {number} height - The list's greatest height, in pixels.
 * @property {string} mark - The character that, typed again, ends what Escape closed.
 * @property {(before: string) => { word: string, lead: number } | null} read - Gives the letters typed at the end of
 *   the text before the cursor and the length of what opened the list before them, or null when nothing opens it.
 * @property {(marks: readonly import('@tiptap/pm/model').Mark[]) => boolean} [isClosedIn] - Whether the list stays
 *   closed in text that has these marks, on the Visual tab.
 * @property {(word: string) => Item[]} find - Gives the items that match the letters, in lower case. An item's code
 *   tells it from the others.
 * @property {(item: Item, place: { isSource: boolean, before: string, after: string }) =>
 *   { text: string, href?: string }} write - Gives the text a pick writes and the address it links to, from whether it
 *   is written as Markdown source and the text of the block, or of the source, on each side of what it replaces.
 * @property {string} [closing] - Text that a pick replaces too when it is right behind the cursor.
 * @property {(items: Item[]) => string} say - Gives what is announced when it changes, empty to announce nothing.
 */

/**
 * Provides a list that opens on typing in the Markdown editor, on both tabs: its items, its place and its keys.
 *
 * @template {{ code: string }} Item
 * @param {object} source - What the editor works on.
 * @param {import('vue').ShallowRef<import('@tiptap/core').Editor | null>} source.editor - TipTap, once it is mounted.
 * @param {import('vue').ComputedRef<globalThis.HTMLElement | undefined>} source.area - The editor's root element.
 * @param {import('vue').Ref<string>} source.tab - The open tab: 'visual' or 'markdown'.
 * @param {() => boolean} source.isReadonly - Whether the text takes no typing.
 * @param {Suggestion<Item>} suggestion - What the list says about itself.
 * @returns {{
 *   id: string,
 *   isOpen: import('vue').ComputedRef<boolean>,
 *   isTyping: import('vue').ComputedRef<boolean>,
 *   items: import('vue').ComputedRef<Item[]>,
 *   word: import('vue').ComputedRef<string>,
 *   selected: import('vue').Ref<number>,
 *   position: import('vue').Ref<Record<string, string>>,
 *   select: (i: number) => void,
 *   pick: (i: number) => void,
 *   close: () => void,
 *   onKeydown: (e: globalThis.KeyboardEvent) => boolean,
 * }} The list's id, whether it is open, whether the cursor is behind what opens it, with or without an item, the items
 *   that match, the letters typed in lower case, the index of the highlighted item, the list's place as a style, the
 *   function that highlights an index, the function that replaces what was typed with the item at an index, the
 *   function that closes the list, and the keydown handler, which tells whether the list took the key.
 */
export const useMarkdownEditorSuggest = (
  { editor, area, tab, isReadonly },
  { height, mark, read, isClosedIn, find, write, closing = '', say },
) => {
  const { isInCode } = useMentions();
  const { announce } = useAnnounce();
  const id = useId();
  // Where what opens the list is, where the cursor is and the letters between, or null away from it.
  /** @type {import('vue').ShallowRef<{ at: number, end: number, word: string } | null>} */
  const match = shallowRef(null);
  // Where the list that Escape closed was opened, moved along as the text before it changes, and on the Markdown tab the
  // source it is counted in.
  let dismissed = null;
  let dismissedIn = '';
  // Where the last pick on the Markdown tab replaced text, the text it replaced and where the cursor was.
  let replaced = null;
  // The element that names the list to assistive technology.
  let named = null;
  // Whether the writer moved the highlight since the last letter was typed.
  let isMoved = false;

  const word = computed(() => match.value?.word.toLowerCase() ?? '');
  const items = computed(() => (match.value ? find(word.value) : []));
  const isOpen = computed(() => items.value.length > 0);
  const isTyping = computed(() => match.value !== null);

  const field = () => area.value?.querySelector('textarea');
  const textElement = () => (tab.value === 'visual' ? editor.value?.view.dom : field());

  const close = () => {
    match.value = null;
  };

  // What is being typed at the cursor, outside code.
  const typed = () => {
    let before;
    let end;
    if (tab.value === 'visual') {
      const { selection } = editor.value.state;
      const { $from } = selection;
      const marks = $from.marks();
      const isCode = $from.parent.type.spec.code || marks.some((m) => m.type.spec.code);
      if (!selection.empty || !$from.parent.isTextblock || isCode || isClosedIn?.(marks)) return null;
      before = $from.parent.textBetween(0, $from.parentOffset, undefined, leafText);
      end = $from.pos;
    } else {
      const source = field();
      if (!source || source.selectionStart !== source.selectionEnd) return null;
      end = source.selectionStart;
      before = source.value.slice(0, end);
    }
    const found = read(before);
    // The Visual tab shows code by its marks and blocks, so a backtick there is a plain character.
    if (!found || (tab.value !== 'visual' && isInCode(before))) return null;
    return { at: end - found.word.length - found.lead, end, word: found.word };
  };

  const { position, place, release } = useMarkdownEditorSuggestPlace(id, height, editor, area, tab, match, close);

  // Follows the cursor. Only typing opens the list; a move of the cursor narrows or closes it.
  const look = (isTyped) => {
    if (isReadonly()) return close();
    const found = typed();
    if (!found || found.at === dismissed) return close();
    if (!isTyped && match.value?.at !== found.at) return close();
    const isSame = match.value?.end === found.end && match.value.word === found.word && match.value.at === found.at;
    if (isSame) return;
    isMoved = false;
    match.value = found;
  };

  // The text of the block around the range on the Visual tab.
  const around = (from, to) => {
    const $from = editor.value.state.doc.resolve(from);
    const { parent } = $from;
    return {
      before: parent.textBetween(0, $from.parentOffset, undefined, leafText),
      after: parent.textBetween(to - $from.start(), parent.content.size, undefined, leafText),
    };
  };

  const pick = (i) => {
    const item = items.value[i];
    if (!item || isReadonly()) return;
    const { at, end } = match.value;
    close();
    if (tab.value === 'visual') {
      const isClosed = around(at, end).after.startsWith(closing);
      const to = isClosed ? end + closing.length : end;
      const { text, href } = write(item, { isSource: false, ...around(at, to) });
      suggestionCommands(editor.value).insertSuggestion({ from: at, to }, text, href);
      suggestionCommands(editor.value).endSuggestionStep();
      return;
    }
    const source = field();
    const to = source.value.startsWith(closing, end) ? end + closing.length : end;
    const { text } = write(item, { isSource: true, before: source.value.slice(0, at), after: source.value.slice(to) });
    // Inserted as typing would, so that the browser can undo it.
    source.setSelectionRange(at, to);
    replaced = { at, to, cursor: end, typed: source.value.slice(at, to) };
    if (!document.execCommand('insertText', false, text)) {
      source.setRangeText(text, at, to, 'end');
      source.dispatchEvent(new Event('input', { bubbles: true }));
    }
  };

  const list = useListNavigation(
    items,
    ({ code }) => pick(items.value.findIndex((item) => item.code === code)),
    `${id}-o-`,
    [word],
  );

  // Items that arrive can push the highlighted one down, so the highlight starts again at the first unless the writer
  // chose it. Declared after the list's own watcher, which keeps the highlighted item, so that this one has the last word.
  watch(items, () => {
    if (!isMoved) list.select(0);
  });

  const select = (i) => {
    isMoved = true;
    list.select(i);
  };

  const onKeydown = (e) => {
    // An input method takes its own keys while it composes.
    if (!isOpen.value || e.isComposing || e.keyCode === 229) return false;
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return false;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      isMoved = true;
      list.onKeydown(e);
    } else if (e.key === 'Enter' || e.key === 'Tab') pick(list.selected.value);
    else if (e.key === 'Escape') {
      dismissed = match.value.at;
      dismissedIn = tab.value === 'visual' ? '' : field().value;
      close();
    } else return false;
    e.preventDefault();
    e.stopPropagation();
    return true;
  };

  const scrollToSelected = () => {
    document.getElementById(`${id}-o-${list.selected.value}`)?.scrollIntoView({ block: 'nearest' });
  };

  watch(
    [match, items],
    async () => {
      if (!isOpen.value) {
        release();
        return;
      }
      place();
      await nextTick();
      scrollToSelected();
    },
    { flush: 'post' },
  );

  // Names the list and its highlighted item on the text, and takes the names off when it closes.
  watch(
    [isOpen, list.selected, items],
    () => {
      if (!isOpen.value) {
        // Another list may have named itself on the text since.
        if (named?.getAttribute('aria-controls') === id) {
          for (const name of ATTRIBUTES) named.removeAttribute(name);
        }
        named = null;
        return;
      }
      named = textElement();
      named?.setAttribute('aria-autocomplete', 'list');
      named?.setAttribute('aria-controls', id);
      named?.setAttribute('aria-activedescendant', `${id}-o-${list.selected.value}`);
    },
    { flush: 'post' },
  );

  watch(
    () => say(items.value),
    (text) => {
      if (text) announce(text);
    },
  );

  // Runs before the selection and the update are told of, so both read the moved place.
  const onTransaction = ({ transaction }) => {
    if (tab.value !== 'visual' || dismissed === null || !transaction.docChanged) return;
    const moved = transaction.mapping.mapResult(dismissed, 1);
    dismissed = moved.deletedAfter ? null : moved.pos;
  };
  // Another mark that is typed ends what Escape closed.
  const lookAfter = (text) => {
    if (text?.includes(mark)) dismissed = null;
    look(text !== null);
  };
  const onUpdate = ({ transaction }) => {
    if (tab.value !== 'visual') return;
    const storage = /** @type {{ mentions: MentionStorage }} */ (/** @type {unknown} */ (editor.value.storage));
    // A change made while the text has no focus, as a command can make, is not typing.
    lookAfter(editor.value.isFocused ? storage.mentions.typedText(transaction) : null);
  };
  const onSelectionUpdate = () => {
    if (tab.value === 'visual') look(false);
  };
  watch(editor, (mounted) => {
    mounted?.on('transaction', onTransaction);
    mounted?.on('update', onUpdate);
    mounted?.on('selectionUpdate', onSelectionUpdate);
  });
  watch(tab, () => {
    dismissed = null;
    close();
  });
  watch(isReadonly, (value) => {
    if (value) close();
  });

  const isSource = (target) => tab.value === 'markdown' && !!target && target === field();
  // Undoing a pick, the browser selects what it brings back, and the next letter typed would replace it, so the cursor
  // goes back to where it was.
  const keepUndone = (source) => {
    const { selectionStart: from, selectionEnd: to, value } = source;
    if (from !== replaced?.at || to !== replaced.to || value.slice(from, to) !== replaced.typed) return;
    source.setSelectionRange(replaced.cursor, replaced.cursor);
  };
  const onInput = (e) => {
    if (!isSource(e.target)) return;
    if (e.inputType === 'historyUndo') keepUndone(e.target);
    const { value } = e.target;
    if (dismissed !== null) dismissed = movedAt(dismissed, dismissedIn, value);
    dismissedIn = value;
    const isTyped =
      document.activeElement === e.target &&
      !!e.inputType &&
      !/^(insertFromPaste|insertFromDrop|history)/.test(e.inputType);
    lookAfter(isTyped ? (e.data ?? '') : null);
  };
  const onSelectionChange = () => {
    if (match.value && isSource(document.activeElement)) look(false);
  };
  const onFocusout = (e) => {
    if (e.target === textElement()) close();
  };
  const listeners = /** @type {[string, (e: globalThis.Event) => void][]} */ ([
    ['input', onInput],
    ['focusout', onFocusout],
    ['selectionchange', onSelectionChange],
  ]);
  for (const [type, listener] of listeners) document.addEventListener(type, listener, true);
  onScopeDispose(() => {
    for (const [type, listener] of listeners) document.removeEventListener(type, listener, true);
  });

  return {
    id,
    isOpen,
    isTyping,
    items,
    word,
    selected: list.selected,
    position,
    select,
    pick,
    close,
    onKeydown,
  };
};
