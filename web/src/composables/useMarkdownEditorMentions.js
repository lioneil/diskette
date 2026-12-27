import { computed, nextTick, onScopeDispose, ref, shallowRef, useId, watch } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useListNavigation } from '@/composables/useListNavigation.js';
import { useMarkdownEditorParts } from '@/composables/useMarkdownEditorParts.js';
import { useMentions } from '@/composables/useMentions.js';
import { useMeta } from '@/composables/useMeta.js';
import { useTextAreaCaret } from '@/composables/useTextAreaCaret.js';

const HEIGHT = 232;
// Two rows: with less room than this on its side, the list takes the other side.
const LEAST_HEIGHT = 96;
const GAP = 6;
const EDGE = 8;
const ATTRIBUTES = ['aria-controls', 'aria-activedescendant'];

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
  const { boxAt } = useTextAreaCaret();
  const { announce } = useAnnounce();
  const { meta } = useMeta();
  const id = useId();
  // Where the @ being typed is, where the cursor is and the letters between, or null away from one.
  /** @type {import('vue').ShallowRef<{ at: number, end: number, word: string } | null>} */
  const match = shallowRef(null);
  const position = ref({});
  // The @ whose list Escape closed, and the side of the line the open list is on.
  let dismissed = null;
  let side = '';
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
    if (letters === null || isInCode(before)) return null;
    return { at: end - letters.length - 1, end, word: letters };
  };

  // Follows the cursor. Only typing opens the list; a move of the cursor narrows or closes it.
  const look = (isTyping) => {
    if (isReadonly()) return close();
    const found = typed();
    if (found?.at !== dismissed) dismissed = null;
    if (!found || dismissed !== null) return close();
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
      close();
    } else return false;
    e.preventDefault();
    e.stopPropagation();
    return true;
  };

  // Puts the list under the line of the @, or above it without room, inside the part of the window that shows, which a
  // phone's keyboard shortens. The side holds while the list is open, so it does not jump as the list narrows.
  const place = () => {
    const element = document.getElementById(id);
    if (!element || !match.value) return;
    const { at } = match.value;
    const line = tab.value === 'visual' ? editor.value.view.coordsAtPos(at, 1) : boxAt(field(), at);
    const view = window.visualViewport;
    const [left, top, width, height] = view
      ? [view.offsetLeft, view.offsetTop, view.width, view.height]
      : [0, 0, window.innerWidth, window.innerHeight];
    // The list's full height, its borders included.
    const full = Math.min(element.scrollHeight + element.offsetHeight - element.clientHeight, HEIGHT);
    // Where the list would start below the line and end above it, kept inside what shows.
    const start = Math.max(top + EDGE, line.bottom + GAP);
    const end = Math.min(top + height - EDGE, line.top - GAP);
    const room = { below: top + height - EDGE - start, above: end - top - EDGE };
    side ||= full <= room.below || room.below >= room.above ? 'below' : 'above';
    const other = side === 'below' ? 'above' : 'below';
    if (room[side] < Math.min(full, LEAST_HEIGHT) && room[other] > room[side]) side = other;
    const tallest = Math.max(0, Math.min(HEIGHT, room[side]));
    const x = Math.max(left + EDGE, Math.min(line.left - GAP, left + width - element.offsetWidth - EDGE));
    const y = side === 'below' ? start : end - Math.min(full, tallest);
    position.value = { left: `${x}px`, top: `${y}px`, maxHeight: `${tallest}px` };
  };

  const scrollToSelected = () => {
    document.getElementById(`${id}-o-${list.selected.value}`)?.scrollIntoView({ block: 'nearest' });
  };

  watch(
    [match, members],
    async () => {
      if (!isOpen.value) {
        side = '';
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

  const onUpdate = ({ transaction }) => {
    if (tab.value !== 'visual') return;
    const isPasted = transaction.getMeta('paste') || ['paste', 'drop'].includes(transaction.getMeta('uiEvent'));
    // The history plugin marks an undo and a redo with its own key.
    look(!isPasted && transaction.getMeta('addToHistory') !== false && !transaction.getMeta('history$'));
  };
  const onSelectionUpdate = () => {
    if (tab.value === 'visual') look(false);
  };
  watch(editor, (mounted) => {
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
    look(!!e.inputType && !/^(insertFromPaste|insertFromDrop|history)/.test(e.inputType));
  };
  const onSelectionChange = () => {
    if (match.value && isSource(document.activeElement)) look(false);
  };
  const onFocusout = (e) => {
    if (e.target === textElement()) close();
  };
  // The list follows its line as the page scrolls or the window changes size.
  const onMove = (e) => {
    if (isOpen.value && e.target !== document.getElementById(id)) place();
  };
  const listeners = /** @type {[globalThis.EventTarget | null, string, (e: globalThis.Event) => void][]} */ ([
    [document, 'input', onInput],
    [document, 'focusout', onFocusout],
    [document, 'selectionchange', onSelectionChange],
    [window, 'scroll', onMove],
    [window, 'resize', onMove],
    [window.visualViewport, 'resize', onMove],
    [window.visualViewport, 'scroll', onMove],
  ]);
  for (const [target, type, listener] of listeners) target?.addEventListener(type, listener, true);
  onScopeDispose(() => {
    for (const [target, type, listener] of listeners) target?.removeEventListener(type, listener, true);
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
