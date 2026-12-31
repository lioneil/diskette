import { computed, nextTick, onMounted, onScopeDispose, ref, shallowRef, watch } from 'vue';
import { useMarkdownEditorImage } from '@/composables/useMarkdownEditorImage.js';
import { useMarkdownEditorImages } from '@/composables/useMarkdownEditorImages.js';
import { useMarkdownEditorLink } from '@/composables/useMarkdownEditorLink.js';
import { useMarkdownEditorMentions } from '@/composables/useMarkdownEditorMentions.js';
import { useMarkdownEditorParts } from '@/composables/useMarkdownEditorParts.js';
import { useMarkdownEditorWikiLinks } from '@/composables/useMarkdownEditorWikiLinks.js';

const trimEnd = (text) => text.replace(/\s+$/, '');

/**
 * Provides the Markdown editor's behavior: TipTap on the Visual tab and the source on the Markdown tab, shared with the
 * toolbar, the tabs, the link box, the images and the lists that open on @ and [[. It opens on mount, on the Markdown tab when the
 * Visual tab would change how the text is saved.
 *
 * @param {object} props - The editor's props.
 * @param {string} props.source - The Markdown the editor opens with, read once.
 * @param {string} props.ariaLabel - The name of the text being edited.
 * @param {string} props.path - The project-relative path of the file the text is in.
 * @param {boolean} props.disabled - Whether saving is off.
 * @param {boolean} props.saveDisabled - Whether saving alone is off.
 * @param {boolean} props.stickyFooter - Whether the bottom bar pins, so the cursor is kept clear of it.
 * @param {boolean} props.readonly - Whether the text takes no typing and the toolbar and the link box change nothing.
 * @param {boolean} props.required - Whether saving is off while the text is blank.
 * @param {number} props.sourceHeight - The least height of the Markdown source in px when the editor opens.
 * @param {import('@/composables/useMarkdownEditorImages.js').EditorImages | null} [props.images] - Where the text's
 *   images come from; without it a source is loaded as written.
 * @param {object} elements - The elements the editor works in.
 * @param {import('vue').ComputedRef<globalThis.HTMLElement | undefined>} elements.area - The editor's root element.
 * @param {import('vue').ComputedRef<globalThis.HTMLElement | undefined>} elements.mount - The element TipTap mounts in.
 * @param {(text: string) => void} onSave - Called with the text to save.
 * @param {() => void} onCancel - Called when the edit is to be dropped.
 * @returns {{
 *   tab: import('vue').Ref<string>,
 *   isMarkdownNeeded: import('vue').Ref<boolean>,
 *   draft: import('vue').Ref<string>,
 *   sourceMinHeight: import('vue').Ref<string>,
 *   isSaveOff: import('vue').ComputedRef<boolean>,
 *   isOffered: boolean,
 *   isSending: import('vue').ComputedRef<boolean>,
 *   images: Set<import('@/composables/useMarkdownEditorImage.js').ShownImage>,
 *   failure: import('vue').Ref<{ title: string, reason: string } | null>,
 *   onPaste: (e: globalThis.ClipboardEvent) => void,
 *   onDragover: (e: globalThis.DragEvent) => void,
 *   onDragleave: (e: globalThis.DragEvent) => void,
 *   onDrop: (e: globalThis.DragEvent) => void,
 *   onKeydown: (e: globalThis.KeyboardEvent) => void,
 *   save: () => void,
 *   focus: (at?: 'start' | null) => Promise<void>,
 *   text: () => string,
 *   isChanged: () => boolean,
 *   fill: (value: string) => Promise<void>,
 *   keepImages: () => void,
 * }} The open tab ('visual' or 'markdown'), whether the text needs the Markdown tab to keep its fidelity, the
 *   Markdown source and its least height as a CSS length, whether saving is off (also while an image is being sent),
 *   whether the editor takes images, whether one is being sent, the images the Visual tab draws, the last refused
 *   one, the frame's paste and drag handlers, the keydown handler that runs before the editor sees a key (Ctrl+Enter
 *   saves, the open list of mentions or of pages and tickets takes its own keys, Escape closes the link box or puts back the image
 *   description, and otherwise cancels), the function that saves unless saving is off, the function that puts the cursor in the text once the editor has opened (at its
 *   start, or where it was when given null), the function that gives the text, whether it differs from the text the
 *   editor was last filled with or an image is being sent, the function that starts the edit again from another text, with nothing to undo,
 *   and the function that keeps the images that the text last saved or given out names.
 */
export const useMarkdownEditor = (props, { area, mount }, onSave, onCancel) => {
  const tab = ref('visual');
  const isMarkdownNeeded = ref(false);
  const draft = ref(props.source);
  const sourceMinHeight = ref(`${props.sourceHeight}px`);
  // The Visual tab's Markdown once it has changed, followed only where a blank text turns saving off.
  /** @type {import('vue').Ref<string | null>} */
  const written = ref(null);
  /** @type {import('vue').ShallowRef<import('@tiptap/core').Editor | null>} */
  const editor = shallowRef(null);
  let linkAddress = null;
  let endStep = null;
  // Whether the Visual tab's text changed since it was last set from draft.
  let changed = false;
  // The text the editor was last filled with, which an edit is compared against.
  let filled = props.source;
  // The source the Visual tab's text was last read from or written to, which a switch back compares with draft.
  let synced = props.source;
  let opened = Promise.resolve();
  let isGone = false;

  const isReadonly = () => props.readonly;
  const link = useMarkdownEditorLink(editor, (href) => linkAddress(href), isReadonly);
  const image = useMarkdownEditorImage(editor, area, isReadonly);
  const images = useMarkdownEditorImages(editor, area, tab, isReadonly, props, {
    focus: (at) => focusText(at),
    read: () => text(),
  });
  const mentions = useMarkdownEditorMentions(editor, area, tab, isReadonly);
  // A title can hold an @, so both lists could open on the same letters. The team's goes first.
  const wikiLinks = useMarkdownEditorWikiLinks(
    editor,
    area,
    tab,
    isReadonly,
    () => props.path,
    () => mentions.isOpen.value,
  );
  // The text the owner last took, which is what a save writes.
  let taken = '';
  const resolveImage = (src) => (props.images ? props.images.resolve(src) : src);

  const text = () => (tab.value === 'visual' && editor.value && changed ? editor.value.getMarkdown() : draft.value);
  // A file being sent is a change already, so leaving asks first.
  const isChanged = () => images.isSending.value || trimEnd(text()) !== trimEnd(filled);
  // Gives the owner the text and remembers it as the one a save writes.
  const take = () => {
    taken = text();
    return taken;
  };
  const keepImages = () => images.keep(taken);

  // TipTap writes an empty line kept between blocks as a non-breaking space, which is blank too.
  const isBlank = computed(() => {
    const shown = tab.value === 'visual' && written.value !== null ? written.value : draft.value;
    return !shown.replaceAll('&nbsp;', '').trim();
  });
  const isSaveOff = computed(
    () => props.disabled || props.saveDisabled || images.isSending.value || (props.required && isBlank.value),
  );

  // Puts the cursor in the text: at `at`, or where it was when that is null. The source field keeps its own.
  const focusText = (/** @type {'start' | null} */ at = 'start') => {
    if (tab.value === 'visual' && editor.value) editor.value.commands.focus(at, { scrollIntoView: false });
    else area.value?.querySelector('textarea')?.focus({ preventScroll: true });
  };

  // The room the pinned toolbar and the pinned bar take from the top and the bottom of the scroller, read each time the
  // editor brings the cursor into view, since a notice makes the bar taller.
  const heightOf = (selector) => (area.value?.querySelector(selector)?.offsetHeight ?? 0) + 5;
  const pinnedRoom = {
    left: 0,
    right: 0,
    get top() {
      return heightOf('.markdown-editor-pinned');
    },
    get bottom() {
      return heightOf('.markdown-editor-pinned-bottom');
    },
  };

  const mountEditor = async () => {
    const { useEditorKit } = await import('@/composables/useEditorKit.js');
    if (isGone || editor.value || !mount.value) return;
    const kit = useEditorKit();
    linkAddress = kit.linkAddress;
    endStep = kit.endStep;
    const created = kit.createEditor(filled, mount.value, resolveImage, image.mounted, mentions.handles);
    created.setOptions({
      editorProps: {
        ...(props.stickyFooter && { scrollThreshold: pinnedRoom, scrollMargin: pinnedRoom }),
        handleClickOn: image.onClickOn,
        handleKeyDown: image.onKeyDown,
        attributes: {
          class: 'markdown markdown-editor-prose',
          role: 'textbox',
          'aria-multiline': 'true',
          'aria-label': props.ariaLabel,
          // Text that takes no typing for a moment keeps the focus only as a Tab stop.
          tabindex: '0',
        },
      },
    });
    // The editor tidies a new document on its first transaction, such as adding an empty last paragraph. Running
    // one now keeps that out of the undo history and out of what counts as a change.
    created.view.dispatch(created.state.tr.setMeta('addToHistory', false));
    created.setEditable(!props.readonly, false);
    created.on('update', () => {
      changed = true;
      if (props.required) written.value = created.getMarkdown();
    });
    changed = false;
    synced = filled;
    editor.value = created;
  };

  // Replaces the Visual tab's text with draft, as one step of the undo history: what is typed next is a step of its own.
  const fillVisual = () => {
    endStep(editor.value);
    editor.value.commands.setContent(draft.value, { contentType: 'markdown' });
    endStep(editor.value);
    synced = draft.value;
    changed = false;
    written.value = null;
  };

  const destroy = () => {
    editor.value?.destroy();
    editor.value = null;
    changed = false;
    written.value = null;
    link.close(false);
  };

  // Shows value on the open tab, or on the Markdown tab when the Visual tab would change how it is saved.
  const show = async (value) => {
    const { useEditorKit } = await import('@/composables/useEditorKit.js');
    if (isGone) return;
    isMarkdownNeeded.value = useEditorKit().fidelity(value).isMarkdownNeeded;
    if (isMarkdownNeeded.value) tab.value = 'markdown';
    await nextTick();
    if (tab.value === 'visual') await mountEditor();
  };

  // Starts the edit again from value. The new editor has an empty undo history, so Undo never brings back the text that
  // was given up. The Markdown tab gets its editor on the next switch.
  const fill = async (value) => {
    filled = value;
    draft.value = value;
    destroy();
    await show(value);
  };

  const open = async () => {
    await show(props.source);
    focusText();
  };

  const focus = async (/** @type {'start' | null | undefined} */ at) => {
    await opened;
    focusText(at);
  };

  // Switches tab and, unless refocus is false, puts the cursor in the text that opens.
  const setTab = async (name, refocus = true) => {
    if (tab.value === name) return;
    link.close(false);
    if (name === 'markdown') {
      const shown = mount.value?.parentElement?.getBoundingClientRect().height;
      if (shown) sourceMinHeight.value = `${shown}px`;
      if (editor.value && changed) {
        draft.value = editor.value.getMarkdown();
        synced = draft.value;
      }
      tab.value = 'markdown';
      await nextTick();
    } else {
      tab.value = 'visual';
      await nextTick();
      // Opened with the text the edit started with, so Undo can go back to it.
      if (!editor.value) await mountEditor();
      if (editor.value && draft.value !== synced) fillVisual();
    }
    if (refocus) focusText();
  };

  const save = () => {
    if (isSaveOff.value) return;
    images.dismiss();
    onSave(take());
  };

  // Runs before the editor sees the key, so Ctrl+Enter saves where TipTap would add a line break.
  const onKeydown = (e) => {
    if (mentions.onKeydown(e) || wikiLinks.onKeydown(e)) return;
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      mentions.close();
      wikiLinks.close();
      save();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (link.isOpen.value) link.close();
      else {
        const figure = e.target.closest('[data-component="MarkdownEditorImage"]');
        if (figure) image.revert(figure);
        else onCancel();
      }
    }
  };

  watch(
    () => props.readonly,
    (value) => editor.value?.setEditable(!value, false),
  );

  onMounted(() => {
    opened = open();
  });
  onScopeDispose(() => {
    isGone = true;
    destroy();
  });

  useMarkdownEditorParts({ editor, tab, setTab, isReadonly, link, image, images, mentions, wikiLinks });

  return {
    tab,
    isMarkdownNeeded,
    draft,
    sourceMinHeight,
    isSaveOff,
    isOffered: images.isOffered,
    isSending: images.isSending,
    images: image.mounted,
    failure: images.failure,
    onPaste: images.onPaste,
    onDragover: images.onDragover,
    onDragleave: images.onDragleave,
    onDrop: images.onDrop,
    onKeydown,
    save,
    focus,
    text: take,
    isChanged,
    fill,
    keepImages,
  };
};
