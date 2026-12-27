import { computed, nextTick, shallowReactive } from 'vue';
import { useMarkdownEditorParts } from '@/composables/useMarkdownEditorParts.js';

/**
 * An image the Visual tab draws.
 *
 * @typedef {object} ShownImage
 * @property {number} key - Tells the images apart.
 * @property {globalThis.HTMLElement} dom - The element around the image and what is drawn with it.
 * @property {globalThis.HTMLElement} below - Where the description is drawn, under the image.
 * @property {globalThis.HTMLElement} corner - Where the Remove button is drawn, over the image.
 * @property {() => number} getPos - The image's place in the text.
 * @property {string} alt - The description.
 * @property {string} opened - The description the image had when it was selected, which Escape puts back.
 * @property {boolean} isSelected - Whether the image is selected.
 */

/**
 * Provides the images of the Markdown editor's Visual tab and the description of the selected one. The editor makes it
 * from what it works on; the parts call with nothing and get the editor's.
 *
 * @param {import('vue').ShallowRef<import('@tiptap/core').Editor | null>} [editor] - TipTap, once it is mounted.
 * @param {import('vue').ComputedRef<globalThis.HTMLElement | undefined>} [area] - The editor's root element.
 * @param {() => boolean} [isReadonly] - Whether the text takes no typing.
 * @returns {{
 *   mounted: Set<ShownImage>,
 *   isEditable: import('vue').ComputedRef<boolean>,
 *   open: (image: ShownImage) => void,
 *   describe: (text: string) => void,
 *   leave: () => void,
 *   revert: (dom: globalThis.Element) => void,
 *   remove: (image: ShownImage) => void,
 *   onClickOn: (view: object, pos: number, node: import('@tiptap/pm/model').Node, nodePos: number,
 *     event: globalThis.MouseEvent, direct: boolean) => boolean,
 *   onKeyDown: (view: object, e: globalThis.KeyboardEvent) => boolean,
 * }} The images the editor kit draws, whether they can be changed, the function that selects an image and puts the
 *   cursor in its description, the function that changes the selected image's description, the function that returns
 *   the cursor to the text behind the image, the function that does so after putting back the description of the image
 *   at dom, the function that takes an image out of the text, and the editor's click and key handlers: a click on an
 *   image opens it, and Tab goes to the description from a selected image, also in a list or a table, where the editor
 *   would use the key itself.
 */
export const useMarkdownEditorImage = (editor, area, isReadonly) => {
  if (!editor) return useMarkdownEditorParts().image;
  /** @type {Set<ShownImage>} */
  const mounted = shallowReactive(new Set());
  const isEditable = computed(() => !isReadonly());

  // The selection as an image, read afresh each time, since an edit or an undo moves it.
  const selected = () => {
    const { from, to, node } = /** @type {import('@tiptap/pm/state').NodeSelection} */ (editor.value.state.selection);
    return node?.type.name === 'image' ? { from, to, node } : null;
  };

  const focusField = async () => {
    await nextTick();
    const field = /** @type {HTMLInputElement | null | undefined} */ (
      area.value?.querySelector('[data-component="MarkdownEditorImageField"]')
    );
    field?.focus({ preventScroll: true });
    field?.select();
    // The image first, so it is in view with its field.
    field?.closest('[data-component="MarkdownEditorImage"]').scrollIntoView({ block: 'nearest' });
    field?.scrollIntoView({ block: 'nearest' });
  };

  const select = (pos) => {
    editor.value.commands.setNodeSelection(pos);
    focusField();
  };

  const open = (image) => {
    if (!isReadonly()) select(image.getPos());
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
    const chain = editor.value.chain();
    if (image) chain.setTextSelection(image.to);
    chain.focus(null, { scrollIntoView: false }).run();
  };

  const revert = (dom) => {
    const image = [...mounted].find((one) => one.dom === dom);
    if (!image?.isSelected) {
      editor.value.commands.focus(null, { scrollIntoView: false });
      return;
    }
    if (image.alt !== image.opened) describe(image.opened);
    leave();
  };

  const remove = (image) => {
    if (!isReadonly()) editor.value.chain().setNodeSelection(image.getPos()).deleteSelection().focus().run();
  };

  const onClickOn = (view, pos, node, nodePos, event, direct) => {
    if (!direct || node.type.name !== 'image' || isReadonly()) return false;
    select(nodePos);
    return true;
  };

  const onKeyDown = (view, e) => {
    if (e.key !== 'Tab' || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return false;
    if (!selected() || isReadonly()) return false;
    focusField();
    return true;
  };

  return { mounted, isEditable, open, describe, leave, revert, remove, onClickOn, onKeyDown };
};
