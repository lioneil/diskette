import { computed, nextTick, onScopeDispose, ref, watch } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useImageAlt } from '@/composables/useImageAlt.js';
import { useMarkdownEditorParts } from '@/composables/useMarkdownEditorParts.js';

const TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml'];
const MAX_SIZE = 10 * 1024 * 1024;
const WRONG_TYPE = 'Use a PNG, JPEG, GIF, WebP or SVG image.';
const TOO_LARGE = 'An image can be up to 10 MB.';
const UNREACHABLE = 'The board cannot reach Diskette. Add the image again once it is running.';
// The name a browser gives every screenshot on the clipboard, which says nothing about the image.
const PASTE_NAME = 'image.png';

// Why a file is not worth sending, or an empty string when it is. A file the browser gives no type is left to the server,
// which reads the content.
const refusal = (file) => {
  if (file.type && !TYPES.includes(file.type)) return WRONG_TYPE;
  return file.size > MAX_SIZE ? TOO_LARGE : '';
};

// The reason shown for a send that failed. The size is checked before sending, so what the server finds invalid is the
// content's type.
const reasonOf = (error) => {
  if (error.offline) return UNREACHABLE;
  return error.status === 422 ? WRONG_TYPE : error.message;
};

// Whether a file is a dropped folder: it has no type and cannot be read, and its send fails as an unreachable server does.
const isFolder = async (file) => {
  if (file.type) return false;
  try {
    await file.slice(0, 1).arrayBuffer();
    return false;
  } catch {
    return true;
  }
};

// A file's label at the start of a sentence, for a pasted screenshot that has no name.
const heading = (label) => (label === 'image' ? 'Image' : label);

// Whether a clipboard's text says nothing but the names of its files, as some file managers put beside a copied file.
const isOnlyNames = (text, files) => {
  const names = files.map((file) => file.name);
  return text
    .split(/[\r\n]+/)
    .map((line) => line.trim())
    .every((line) => !line || names.includes(line));
};

// The editors on the page that take images, each with its ticket's code, the text it has now and the files it is to
// remove.
const openEditors = new Set();

/**
 * Where the images of an editor's text come from.
 *
 * @typedef {object} EditorImages
 * @property {() => string} code - The code of the ticket the text belongs to.
 * @property {(src: string) => string} resolve - The URL that shows an image's source, empty for one not loaded.
 * @property {(file: File, name: string) => Promise<{ name: string, src: string, alt: string }>} send - Adds a file,
 *   named by the sender or by the server when name is empty.
 * @property {(code: string, name: string, keepalive?: boolean) => Promise<void>} remove - Removes a file of a ticket.
 */

/**
 * The commands the editor kit adds for a file being sent. TipTap's own types do not know them.
 *
 * @typedef {object} ImageCommands
 * @property {(element: globalThis.HTMLElement) => boolean} showSendingRow - Shows the element at the cursor.
 * @property {() => boolean} hideSendingRow - Takes the row out.
 * @property {(attrs: { src: string, alt: string }) => boolean} insertSentImage - Puts an image where the row is.
 * @property {() => boolean} endImageStep - Ends the image's step of the undo history.
 */

/**
 * The editor's commands, typed with the ones for a file being sent.
 *
 * @param {import('@tiptap/core').Editor | null | undefined} editor - TipTap, once it is mounted.
 * @returns {ImageCommands | undefined} The commands, undefined without an editor.
 */
const imageCommands = (editor) => /** @type {ImageCommands | undefined} */ (/** @type {unknown} */ (editor?.commands));

/**
 * Provides the adding of images to the Markdown editor: taking files that are pasted, dropped or picked and sending them
 * one after another, and removing the ones the edit added and did not keep. The editor makes it from what it works on;
 * the parts call with nothing and get the editor's.
 *
 * A file the edit added is removed when the editor's scope ends, or the page goes away, unless the kept text names it.
 * The kept text is empty until keep is called. While another open edit of the same ticket names the file, that edit takes
 * it over and removes it when it ends. The server refuses to remove a file that a saved text names.
 *
 * @param {import('vue').ShallowRef<import('@tiptap/core').Editor | null>} [editor] - TipTap, once it is mounted.
 * @param {import('vue').ComputedRef<globalThis.HTMLElement | undefined>} [area] - The editor's root element.
 * @param {import('vue').Ref<string>} [tab] - The open tab: 'visual' or 'markdown'.
 * @param {() => boolean} [isReadonly] - Whether the text takes no typing.
 * @param {{ images?: EditorImages | null }} [props] - The editor's props; without images it takes no files.
 * @param {object} [text] - The editor's text.
 * @param {(at: 'start' | null) => void} text.focus - Puts the cursor in the text.
 * @param {() => string} text.read - The text as it is now, on either tab.
 * @returns {{
 *   isOffered: boolean,
 *   isAttachable: import('vue').ComputedRef<boolean>,
 *   isSending: import('vue').ComputedRef<boolean>,
 *   sending: import('vue').Ref<string>,
 *   row: globalThis.HTMLElement,
 *   isInText: import('vue').ComputedRef<boolean>,
 *   isDropping: import('vue').Ref<boolean>,
 *   failure: import('vue').Ref<{ title: string, reason: string } | null>,
 *   dismiss: () => void,
 *   keep: (text: string) => void,
 *   pick: () => void,
 *   onPick: (e: globalThis.Event) => void,
 *   onPickCancel: () => void,
 *   onPaste: (e: globalThis.ClipboardEvent) => void,
 *   onDragover: (e: globalThis.DragEvent) => void,
 *   onDragleave: (e: globalThis.DragEvent) => void,
 *   onDrop: (e: globalThis.DragEvent) => void,
 * }} Whether the editor has images at all, whether it takes a file now, whether files are being sent, the name of the
 *   one being sent (empty between sends), the element of the row in the Visual tab's text and whether the row is shown
 *   there, whether a file is held over the editor, the last refused file (null once dismissed), the function that
 *   dismisses it, the function that marks a text as the one that stays, the function that opens the file picker, the
 *   picker's change and cancel handlers, and the frame's paste and drag handlers.
 */
export const useMarkdownEditorImages = (editor, area, tab, isReadonly, props, text) => {
  if (!editor) return useMarkdownEditorParts().images;
  const { announce } = useAnnounce();
  const isOffered = !!props.images;
  const isAttachable = computed(() => !!props.images && !isReadonly());
  const sending = ref('');
  const isSending = computed(() => sending.value !== '');
  const isInText = computed(() => tab.value === 'visual');
  const isDropping = ref(false);
  /** @type {import('vue').Ref<{ title: string, reason: string } | null>} */
  const failure = ref(null);
  const row = document.createElement('div');
  const queue = [];
  const added = new Set();
  let kept = '';
  let isGone = false;
  // A drag that started in this page moves text or an image around, and brings no file.
  let isFromPage = false;
  const { escapeAlt } = useImageAlt();
  // The ticket is read now: the drawer may show another one by the time a file is removed.
  const code = props.images?.code();
  const self = { code, read: text?.read, added };
  if (props.images) openEditors.add(self);

  const lines = [];
  let speaking;
  // Lines said in the same moment go out as one message, since the live region reads only the last one set. A timer,
  // and no microtask, takes in what follows the end of one file and the start of the next.
  const say = (line) => {
    lines.push(line.replace(/\.$/, ''));
    clearTimeout(speaking);
    speaking = setTimeout(() => announce(lines.splice(0).join('. ')));
  };

  // Shows and announces why a file was left out.
  const refuse = (label, reason) => {
    failure.value = { title: `${heading(label)} was not added`, reason };
    say(`${heading(label)} was not added. ${reason}`);
  };

  const discard = (name, keepalive) => {
    // A refusal means that another text uses the file, so there is nothing to tell.
    props.images.remove(code, name, keepalive).catch(() => {});
  };

  // Removes the added files the kept text does not name. A request that outlives the page is sent when the page goes,
  // and then every unsaved text goes with it, so no other edit is asked.
  const clean = (isLeaving = false) => {
    for (const name of added) {
      const image = `images/${name}`;
      if (kept.includes(image)) continue;
      added.delete(name);
      const user =
        !isLeaving &&
        [...openEditors].find((other) => other !== self && other.code === code && other.read().includes(image));
      if (user) user.added.add(name);
      else discard(name, isLeaving);
    }
  };

  // Writes the image's Markdown at the cursor of the source field, as typing would when the field has the focus, so
  // that the browser can undo it.
  const insertSource = (markdown) => {
    const field = area.value?.querySelector('textarea');
    if (!field) return;
    field.setSelectionRange(field.selectionEnd, field.selectionEnd);
    if (document.activeElement === field) {
      document.execCommand('insertText', false, markdown);
    } else {
      field.setRangeText(markdown, field.selectionEnd, field.selectionEnd, 'end');
      field.dispatchEvent(new Event('input', { bubbles: true }));
    }
  };

  const insert = ({ src, alt }) => {
    if (isInText.value && editor.value) {
      // Read again for the second command: each read of the commands holds one transaction.
      imageCommands(editor.value).insertSentImage({ src, alt });
      imageCommands(editor.value).endImageStep();
    } else {
      insertSource(`![${escapeAlt(alt)}](${src})`);
    }
  };

  // Shows the row in the text and brings it into view.
  const showRow = async () => {
    imageCommands(editor.value)?.showSendingRow(row);
    await nextTick();
    if (isInText.value) row.scrollIntoView({ block: 'nearest' });
  };

  // Sends one file and puts its image in the text, or says why not.
  const sendFile = async ({ file, name, label }) => {
    const isFirst = !isSending.value;
    sending.value = label;
    say(`Adding ${label}`);
    if (isFirst) showRow();
    let image;
    try {
      image = await props.images.send(file, name);
    } catch (error) {
      const reason = (await isFolder(file)) ? WRONG_TYPE : reasonOf(error);
      if (!isGone) refuse(label, reason);
      return;
    }
    added.add(image.name);
    // An answer that comes after the editor is gone has no text to go in.
    if (isGone) {
      clean();
      return;
    }
    insert(image);
    say(`${heading(label)} added`);
  };

  // One file at a time, so the images go in the order given.
  const drain = async () => {
    while (queue.length && !isGone) {
      const next = queue.shift();
      const reason = refusal(next.file);
      if (reason) refuse(next.label, reason);
      else await sendFile(next);
    }
    sending.value = '';
    imageCommands(editor.value)?.hideSendingRow();
  };

  // Queues the files a paste, a drop or the picker brought.
  const take = (files, isPaste = false) => {
    if (!files.length) return;
    failure.value = null;
    for (const file of files) {
      const isNameless = isPaste && file.name === PASTE_NAME;
      queue.push({ file, name: isNameless ? '' : file.name, label: isNameless ? 'image' : file.name });
    }
    // A drain that waits for a send takes these too.
    if (!isSending.value) drain();
  };

  // The picker returns the focus to what had it, which may be the page or a field. It goes to the text unless it is
  // there or on the button already.
  const onPickCancel = () => {
    const held = document.activeElement?.closest('.markdown-editor-prose, textarea, [data-tool="image"]');
    if (!held || !area.value?.contains(held)) text.focus(null);
  };

  // Opens the file picker through its hidden field.
  const pick = () => {
    /** @type {globalThis.HTMLElement | null | undefined} */ (
      area.value?.querySelector('[data-component="MarkdownEditorPicker"]')
    )?.click();
  };

  const onPick = (e) => {
    const files = [...e.target.files];
    // Emptied, so that picking the same file again is a change too.
    e.target.value = '';
    onPickCancel();
    take(files);
  };

  // A word processor or a spreadsheet puts a picture of the copied text beside it, and there the text is what is meant.
  const onPaste = (e) => {
    const files = [...e.clipboardData.files];
    if (!isAttachable.value || !files.length || !isOnlyNames(e.clipboardData.getData('text/plain'), files)) return;
    e.preventDefault();
    e.stopPropagation();
    take(files, true);
  };

  // A drag this editor takes: files from outside the page.
  const isFileDrag = (e) => isAttachable.value && !isFromPage && e.dataTransfer.types.includes('Files');

  const onDragover = (e) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
    isDropping.value = true;
  };

  // Leaving one child of the editor for another is not leaving the editor.
  const onDragleave = (e) => {
    if (!area.value?.contains(e.relatedTarget)) isDropping.value = false;
  };

  const onDrop = (e) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    e.stopPropagation();
    isDropping.value = false;
    // A drop moves no focus, and a letter typed with the focus on the page runs a shortcut.
    text.focus(null);
    take([...e.dataTransfer.files]);
  };

  // Clears the banner of a refusal, which the next save does.
  const dismiss = () => {
    failure.value = null;
  };

  // Marks the text whose images stay when the editor goes.
  const keep = (value) => {
    kept = value;
  };

  // A Markdown tab that switches to the Visual tab for the first time mounts the editor, perhaps during a send.
  watch(editor, (mounted) => {
    if (mounted && isSending.value) imageCommands(mounted).showSendingRow(row);
  });

  // Marks a drag as one of this page's own.
  const onDragStart = () => {
    isFromPage = true;
  };
  // A drag whose source left the page ends with no dragend, so the next press ends it too.
  const onDragStop = () => {
    isFromPage = false;
  };
  // No pointer event reaches a page during a drag, so one says that the drag is over, however it ended.
  const onPointerMove = () => {
    isDropping.value = false;
  };
  const onPageHide = (e) => {
    if (!e.persisted) clean(true);
  };
  const listeners = {
    dragstart: onDragStart,
    dragend: onDragStop,
    pointerdown: onDragStop,
    pointermove: onPointerMove,
    pagehide: onPageHide,
  };
  for (const [type, listener] of Object.entries(listeners)) window.addEventListener(type, listener, true);

  onScopeDispose(() => {
    isGone = true;
    clearTimeout(speaking);
    for (const [type, listener] of Object.entries(listeners)) window.removeEventListener(type, listener, true);
    openEditors.delete(self);
    clean();
  });

  return {
    isOffered,
    isAttachable,
    isSending,
    sending,
    row,
    isInText,
    isDropping,
    failure,
    dismiss,
    keep,
    pick,
    onPick,
    onPickCancel,
    onPaste,
    onDragover,
    onDragleave,
    onDrop,
  };
};
