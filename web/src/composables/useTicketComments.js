import { computed, nextTick, reactive, shallowRef, toRef, watch } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useCommentList } from '@/composables/useCommentList.js';
import { useCommentOrder } from '@/composables/useCommentOrder.js';
import { useConfirmDialog } from '@/composables/useConfirmDialog.js';
import { useItems } from '@/composables/useItems.js';
import { useMeta } from '@/composables/useMeta.js';
import { useToast } from '@/composables/useToast.js';

/**
 * Provides the Comments section: its rows in the chosen order, the comments held on screen while they are edited, and the
 * delete of a comment.
 *
 * @param {object} props - The section's props.
 * @param {import('@/api/tickets.js').Comment[]} props.items - The ticket's comments, oldest first.
 * @param {string} props.itemTitle - The key of a comment that holds its text.
 * @param {string} props.itemValue - The key of a comment that identifies it.
 * @param {string} props.code - The ticket's code.
 * @param {ReturnType<typeof import('@/composables/useCommentWrites.js').useCommentWrites>} props.writes - The comment
 *   writes.
 * @param {object} elements - The elements the section works in.
 * @param {import('vue').ComputedRef<globalThis.HTMLElement | undefined>} elements.area - The section's root element.
 * @param {import('vue').Ref<{ focus: () => void } | null>} elements.composer - The composer.
 * @returns {{
 *   rows: import('vue').ComputedRef<{
 *     value: string,
 *     raw: import('@/api/tickets.js').Comment,
 *   }[]>,
 *   canWrite: import('vue').ComputedRef<boolean>,
 * }} The comments as shown, the newest or the oldest first, and whether the board may write them.
 */
export const useTicketComments = (props, { area, composer }) => {
  const { canWrite } = useMeta();
  const { order } = useCommentOrder();
  const { announce } = useAnnounce();
  const { ask } = useConfirmDialog();
  const { toast } = useToast();

  // The comments being edited, each as last seen.
  const held = shallowRef(new Map());
  const idOf = (comment) => comment[props.itemValue];

  const hold = (comment) => {
    held.value = new Map(held.value).set(idOf(comment), comment);
  };
  const release = (id) => {
    const next = new Map(held.value);
    next.delete(id);
    held.value = next;
  };

  watch(
    () => props.items,
    (items) => {
      for (const comment of items) if (held.value.has(idOf(comment))) held.value.set(idOf(comment), comment);
    },
  );

  // A comment deleted elsewhere while it is edited keeps its place. An id is a file name, so its order is the server's.
  const shown = computed(() => {
    const ids = new Set(props.items.map(idOf));
    const gone = [...held.value.values()].filter((c) => !ids.has(idOf(c)));
    if (!gone.length) return props.items;
    return [...props.items, ...gone].sort((a, b) => (idOf(a) < idOf(b) ? -1 : 1));
  });
  const items = useItems(
    reactive({ items: shown, itemTitle: toRef(props, 'itemTitle'), itemValue: toRef(props, 'itemValue') }),
  );
  const rows = computed(() => {
    const sign = order.value === 'oldest' ? 1 : -1;
    return items.value.toSorted((a, b) => sign * (Date.parse(a.raw.created) - Date.parse(b.raw.created)));
  });

  const focusComposer = () => composer.value?.focus();

  // The Edit buttons in the order shown, each with the id of its comment.
  const edits = () =>
    [...(area.value?.querySelectorAll('[data-action="edit"]') ?? [])].map((button) => ({
      button: /** @type {globalThis.HTMLElement} */ (button),
      id: /** @type {globalThis.HTMLElement} */ (button.closest('[data-id]')).dataset.id,
    }));

  const remove = async (comment) => {
    const ok = await ask({
      title: 'Delete this comment?',
      message: 'Its file is removed from the ticket.',
      action: 'Delete',
      actionColor: 'error',
    });
    if (!ok) return;
    const before = edits();
    const next = before[before.findIndex((e) => e.id === idOf(comment)) + 1]?.id;
    const { error } = await props.writes.remove(props.code, idOf(comment));
    if (error) {
      toast(error.message, 'warning');
      return;
    }
    announce('Comment deleted');
    await nextTick();
    const edit = edits().find((e) => e.id === next);
    if (edit) edit.button.focus();
    else focusComposer();
  };

  useCommentList({
    get code() {
      return props.code;
    },
    get writes() {
      return props.writes;
    },
    hold,
    release,
    remove,
    focusComposer,
  });

  return { rows, canWrite };
};
