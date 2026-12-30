import { ref } from 'vue';
import { useMarkdownEditorParts } from '@/composables/useMarkdownEditorParts.js';

/**
 * Provides the link box of the Markdown editor: the address of the link at the selection, and applying or removing it.
 * The editor makes it from what it works on; the box itself calls with nothing and gets the editor's.
 *
 * @param {import('vue').ShallowRef<import('@tiptap/core').Editor | null>} [editor] - TipTap, once it is mounted.
 * @param {(href: string) => string | null | undefined} [toAddress] - Turns typed text into a link's address, or
 *   nothing when it cannot be one.
 * @param {() => boolean} [isReadonly] - Whether the text takes no typing.
 * @returns {{
 *   isOpen: import('vue').Ref<boolean>,
 *   href: import('vue').Ref<string>,
 *   error: import('vue').Ref<string>,
 *   hasLink: import('vue').Ref<boolean>,
 *   toggle: () => void,
 *   close: (refocus?: boolean) => void,
 *   apply: () => void,
 *   remove: () => void,
 * }} Whether the box is open, its address and its error, whether the selection is a link, the function that opens or
 *   closes the box, the function that closes it and, unless refocus is false, returns to the text, and the functions
 *   that apply and remove the link.
 */
export const useMarkdownEditorLink = (editor, toAddress, isReadonly) => {
  if (!editor) return useMarkdownEditorParts().link;
  const isOpen = ref(false);
  const href = ref('');
  const error = ref('');
  const hasLink = ref(false);

  const open = () => {
    hasLink.value = editor.value.isActive('link');
    href.value = hasLink.value ? editor.value.getAttributes('link').href || '' : '';
    error.value = '';
    isOpen.value = true;
  };

  const close = (refocus = true) => {
    isOpen.value = false;
    if (refocus) editor.value?.commands.focus(null, { scrollIntoView: false });
  };

  const toggle = () => {
    if (isOpen.value) close();
    else open();
  };

  const apply = () => {
    if (isReadonly() || !href.value.trim()) return;
    // An address the link has already is kept, since a file such as config.yml reads as a domain.
    const isUnchanged = hasLink.value && href.value === editor.value.getAttributes('link').href;
    const address = isUnchanged ? href.value : toAddress(href.value);
    if (!address) {
      error.value = 'Use a web or email address';
      return;
    }
    const chain = editor.value.chain().focus();
    if (editor.value.isActive('link')) chain.extendMarkRange('link').setLink({ href: address }).run();
    else if (editor.value.state.selection.empty) {
      chain.insertContent({ type: 'text', text: address, marks: [{ type: 'link', attrs: { href: address } }] }).run();
    } else chain.setLink({ href: address }).run();
    close(false);
  };

  const remove = () => {
    if (isReadonly()) return;
    editor.value.chain().focus().extendMarkRange('link').unsetLink().run();
    close(false);
  };

  return { isOpen, href, error, hasLink, toggle, close, apply, remove };
};
