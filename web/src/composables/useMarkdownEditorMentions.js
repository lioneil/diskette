import { computed, nextTick, onScopeDispose, shallowRef, useId, watch } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useListNavigation } from '@/composables/useListNavigation.js';
import { useMarkdownEditorMentionPlace } from '@/composables/useMarkdownEditorMentionPlace.js';
import { useMarkdownEditorParts } from '@/composables/useMarkdownEditorParts.js';
import { useMentions } from '@/composables/useMentions.js';
import { useMeta } from '@/composables/useMeta.js';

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
 * The commands the editor kit adds for mentions. TipTap's own types do not know them.
 *
 * @typedef {object} MentionCommands
 * @property {(range: { from: number, to: number }, text: string) => boolean} insertMention - Replaces the range with
 *   the text, as a step of its own in the undo history.
 * @property {() => boolean} endMentionStep - Keeps what is typed next out of that step.
 * @property {() => boolean} paintMentions - Colors the mentions again, for a team that changed.
 */

/**
 * What the editor kit keeps for mentions, loaded with TipTap.
 *
 * @typedef {object} MentionStorage
 * @property {(transaction: import('@tiptap/pm/state').Transaction) => string | null} typedText - The text a change
 *   typed at the cursor, empty for a deletion there, or null for a change that is not typing.
 */

/**
 * The editor's commands, typed with the ones for mentions.
 *
 * @param {import('@tiptap/core').Editor} editor - TipTap.
 * @returns {MentionCommands} The commands.
 */
const mentionCommands = (editor) => /** @type {MentionCommands} */ (/** @type {unknown} */ (editor.commands));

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
  const { typedAfterAt, isInCode } = useMentions();
  const { announce } = useAnnounce();
  const { meta } = useMeta();
  const id = useId();
  // Where the @ being typed is, where the cursor is and the letters between, or null away from one.
  /** @type {import('vue').ShallowRef<{ at: number, end: number, word: string } | null>} */
  const match = shallowRef(null);
  // The @ whose list Escape closed, moved along as the text before it changes, and on the Markdown tab the source it is
  // counted in.
  let dismissed = null;
  let dismissedIn = '';
  // Where the last pick on the Markdown tab replaced text, and the text it replaced.
  let replaced = null;
  // The element that names the list to assistive technology.
  let named = null;

  const team = () => meta.value?.team ?? [];
  const handles = () => team().map((member) => member.handle);
  const word = computed(() => match.value?.word.toLowerCase() ?? '');
  const members = computed(() => {
    if (!match.value) return [];
    return team()
      .filter((m) => m.handle.includes(word.value) || (m.name || m.handle).toLowerCase().includes(word.value))
      .map((m) => ({ code: m.handle, handle: m.handle, name: m.name || m.handle, isAgent: m.kind === 'agent' }));
  });
  const isOpen = computed(() => members.value.length > 0);

  const field = () => area.value?.querySelector('textarea');
  const textElement = () => (tab.value === 'visual' ? editor.value?.view.dom : field());

  const close = () => {
    match.value = null;
  };

  // The mention being typed at the cursor, outside code.
  const typed = () => {
    let before;
    let end;
    if (tab.value === 'visual') {
      const { selection } = editor.value.state;
      const { $from } = selection;
      const isCode = $from.parent.type.spec.code || $from.marks().some((mark) => mark.type.spec.code);
      if (!selection.empty || !$from.parent.isTextblock || isCode) return null;
      before = $from.parent.textBetween(0, $from.parentOffset, undefined, leafText);
      end = $from.pos;
    } else {
      const source = field();
      if (!source || source.selectionStart !== source.selectionEnd) return null;
      end = source.selectionStart;
      before = source.value.slice(0, end);
    }
    const letters = typedAfterAt(before);
    // The Visual tab shows code by its marks and blocks, so a backtick there is a plain character.
    if (letters === null || (tab.value !== 'visual' && isInCode(before))) return null;
    return { at: end - letters.length - 1, end, word: letters };
  };

  const { position, place, release } = useMarkdownEditorMentionPlace(id, editor, area, tab, match, close);

  // Follows the cursor. Only typing opens the list; a move of the cursor narrows or closes it.
  const look = (isTyping) => {
    if (isReadonly()) return close();
    const found = typed();
    if (!found || found.at === dismissed) return close();
    if (!isTyping && match.value?.at !== found.at) return close();
    const isSame = match.value?.end === found.end && match.value.word === found.word && match.value.at === found.at;
    if (!isSame) match.value = found;
  };

  const pick = (i) => {
    const member = members.value[i];
    if (!member || isReadonly()) return;
    const { at, end } = match.value;
    const text = `@${member.handle} `;
    close();
    if (tab.value === 'visual') {
      mentionCommands(editor.value).insertMention({ from: at, to: end }, text);
      mentionCommands(editor.value).endMentionStep();
      return;
    }
    // Inserted as typing would, so that the browser can undo it.
    const source = field();
    source.setSelectionRange(at, end);
    replaced = { at, end, typed: source.value.slice(at, end) };
    if (!document.execCommand('insertText', false, text)) {
      source.setRangeText(text, at, end, 'end');
      source.dispatchEvent(new Event('input', { bubbles: true }));
    }
  };

  const list = useListNavigation(
    members,
    ({ code }) => pick(members.value.findIndex((member) => member.code === code)),
    `${id}-o-`,
    [word],
  );

  const onKeydown = (e) => {
    // An input method takes its own keys while it composes.
    if (!isOpen.value || e.isComposing || e.keyCode === 229) return false;
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return false;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') list.onKeydown(e);
    else if (e.key === 'Enter' || e.key === 'Tab') pick(list.selected.value);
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
    [match, members],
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

  // Names the list and its highlighted member on the text, and takes the names off when it closes.
  watch(
    [isOpen, list.selected, members],
    () => {
      if (!isOpen.value) {
        for (const name of ATTRIBUTES) named?.removeAttribute(name);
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
    () => members.value.length,
    (count) => {
      if (count) announce(`${count} team ${count === 1 ? 'member' : 'members'}`);
    },
  );

  // Runs before the selection and the update are told of, so both read the moved place.
  const onTransaction = ({ transaction }) => {
    if (tab.value !== 'visual' || dismissed === null || !transaction.docChanged) return;
    const moved = transaction.mapping.mapResult(dismissed, 1);
    dismissed = moved.deletedAfter ? null : moved.pos;
  };
  // Another @ that is typed ends what Escape closed.
  const lookAfter = (typed) => {
    if (typed?.includes('@')) dismissed = null;
    look(typed !== null);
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
  watch(
    () => handles().join(),
    () => {
      if (editor.value) mentionCommands(editor.value).paintMentions();
    },
  );
  watch(tab, () => {
    dismissed = null;
    close();
  });
  watch(isReadonly, (value) => {
    if (value) close();
  });

  const isSource = (target) => tab.value === 'markdown' && !!target && target === field();
  // Undoing a pick, the browser selects what it brings back, and the next letter typed would replace it, so the cursor
  // goes behind it instead.
  const keepUndone = (source) => {
    const { selectionStart: from, selectionEnd: to, value } = source;
    if (from !== replaced?.at || to !== replaced.end || value.slice(from, to) !== replaced.typed) return;
    source.setSelectionRange(to, to);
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
    members,
    word,
    selected: list.selected,
    position,
    select: list.select,
    pick,
    close,
    onKeydown,
    handles,
  };
};
