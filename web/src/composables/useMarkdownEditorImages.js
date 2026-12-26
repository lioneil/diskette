import { computed, nextTick, ref } from 'vue';
import { useMarkdownEditorParts } from '@/composables/useMarkdownEditorParts.js';

/**
 * Where the images of an editor's text come from.
 *
 * @typedef {object} EditorImages
 * @property {(src: string) => string} resolve - The URL that shows an image's source, empty for one not loaded.
 * @property {(file: File, name: string) => Promise<{ name: string, src: string, alt: string }>} [send] - Adds a file.
 * @property {(name: string, keepalive?: boolean) => Promise<void>} [remove] - Removes a file that send added.
 */

/**
 * Provides the images of the Markdown editor: the selected one, its description and removing it. The editor makes it
 * from what it works on; the parts call with nothing and get the editor's.
 *
 * @param {import('vue').ShallowRef<import('@tiptap/core').Editor | null>} [editor] - TipTap, once it is mounted.
 * @param {import('vue').ComputedRef<globalThis.HTMLElement | undefined>} [area] - The editor's root element.
 * @param {import('vue').Ref<string>} [tab] - The open tab: 'visual' or 'markdown'.
 * @param {() => boolean} [isReadonly] - Whether the text takes no typing.
 * @returns {{
 *   isDescribing: import('vue').ComputedRef<boolean>,
 *   alt: import('vue').Ref<string | null>,
 *   sync: () => void,
 *   describe: (text: string) => void,
 *   leave: () => void,
 *   remove: () => void,
 *   onClickOn: (view: object, pos: number, node: import('@tiptap/pm/model').Node, nodePos: number,
 *     event: globalThis.MouseEvent, direct: boolean) => boolean,
 *   onKeyDown: (view: object, e: globalThis.KeyboardEvent) => boolean,
 * }} Whether the selected image is being described, its description (null while no image is selected), the function
 *   that reads them from the editor after each of its transactions, the function that changes the description, the
 *   function that returns the cursor to the text behind the image, the function that takes the image out of the text,
 *   and the editor's click and key handlers: a click on an image selects it and puts the cursor in its description, and
 *   Tab goes there from a selected image, also in a list or a table, where the editor would use the key itself.
 */
export const useMarkdownEditorImages = (editor, area, tab, isReadonly) => {
  if (!editor) return useMarkdownEditorParts().images;
  /** @type {import('vue').Ref<string | null>} */
  const alt = ref(null);
  const isDescribing = computed(() => alt.value !== null && tab.value === 'visual' && !isReadonly());

  // The selection as an image, read afresh each time, since an edit or an undo moves it.
  const selected = () => {
    const { from, to, node } = /** @type {import('@tiptap/pm/state').NodeSelection} */ (editor.value.state.selection);
    return node?.type.name === 'image' ? { from, to, node } : null;
  };

  const sync = () => {
    alt.value = editor.value ? (selected()?.node.attrs.alt ?? null) : null;
  };

  const focusField = async () => {
    await nextTick();
    const strip = area.value?.querySelector('[data-component="MarkdownEditorImage"]');
    const field = strip?.querySelector('input');
    field?.focus({ preventScroll: true });
    field?.select();
    // The whole strip, so Remove image is in view with the field.
    strip?.scrollIntoView({ block: 'nearest' });
  };

  const describe = (text) => {
    const image = selected();
    if (!image || isReadonly()) return;
    // A replaced node, and no single changed attribute, lets the history group the keys typed between two pauses.
    editor.value
      .chain()
      .command(({ tr }) => !!tr.setNodeMarkup(image.from, undefined, { ...image.node.attrs, alt: text }))
      .setNodeSelection(image.from)
      .run();
  };

  const leave = () => {
    const image = selected();
    if (image) editor.value.chain().setTextSelection(image.to).focus(null, { scrollIntoView: false }).run();
  };

  const remove = () => {
    if (selected() && !isReadonly()) editor.value.chain().deleteSelection().focus().run();
  };

  const onClickOn = (view, pos, node, nodePos, event, direct) => {
    if (!direct || node.type.name !== 'image' || isReadonly()) return false;
    editor.value.commands.setNodeSelection(nodePos);
    focusField();
    return true;
  };

  const onKeyDown = (view, e) => {
    if (e.key !== 'Tab' || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || !isDescribing.value) return false;
    focusField();
    return true;
  };

  return { isDescribing, alt, sync, describe, leave, remove, onClickOn, onKeyDown };
};
