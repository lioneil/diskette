import { computed, nextTick, onScopeDispose, ref } from 'vue';
import { useCommentList } from '@/composables/useCommentList.js';
import { useFormat } from '@/composables/useFormat.js';
import { useMeta } from '@/composables/useMeta.js';

/**
 * Provides what one comment in the list does: who may change it, when it was edited, its open edit and its delete.
 *
 * @param {{ comment: import('@/api/tickets.js').Comment }} props - The item's props.
 * @param {import('vue').ComputedRef<globalThis.HTMLElement | undefined>} root - The item's root element.
 * @returns {{
 *   list: import('@/composables/useCommentList.js').CommentList,
 *   canChange: import('vue').ComputedRef<boolean>,
 *   editedAt: import('vue').ComputedRef<string>,
 *   isEditing: import('vue').Ref<boolean>,
 *   open: () => Promise<void>,
 *   close: () => Promise<void>,
 * }} What the list shares with its comments, whether the viewer may edit and delete this one, the exact time of its
 *   last edit (empty when it was never edited), whether its editor is open, the function that opens the editor and the
 *   function that closes it and returns the focus to Edit.
 */
export const useCommentItem = (props, root) => {
  const { meta, canWrite } = useMeta();
  const { formatDate } = useFormat();
  const list = useCommentList();

  const canChange = computed(() => canWrite.value && meta.value?.me?.handle === props.comment.author);
  const editedAt = computed(() => (props.comment.edited ? formatDate(props.comment.edited) : ''));
  const isEditing = ref(false);

  const open = async () => {
    // Loaded before the editor shows, so its frame never stands empty while the chunk is fetched.
    await import('@/composables/useEditorKit.js');
    list.hold(props.comment);
    isEditing.value = true;
  };

  const close = async () => {
    const { id } = props.comment;
    isEditing.value = false;
    list.release(id);
    await nextTick();
    // A comment whose file was deleted during the edit leaves the list here, and takes its Edit with it.
    const edit = /** @type {globalThis.HTMLElement | null | undefined} */ (
      root.value?.isConnected ? root.value.querySelector('[data-action="edit"]') : null
    );
    if (edit) edit.focus();
    else list.focusComposer();
  };

  onScopeDispose(() => {
    if (isEditing.value) list.release(props.comment.id);
  });

  return { list, canChange, editedAt, isEditing, open, close };
};
