import { computed, ref, toValue } from 'vue';
import { useConfirm } from '@/composables/useConfirm.js';
import { useFormat } from '@/composables/useFormat.js';
import { usePlanningFocus } from '@/composables/usePlanningFocus.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { useSprintWrites } from '@/composables/useSprintWrites.js';

// The sprints with a start or a completion waiting for the server's answer. A card's buttons and its menu share it, so
// a second press while the first is under way does nothing.
/** @type {import('vue').Ref<string[]>} */
const pending = ref([]);

/**
 * The Start and Complete buttons of a sprint's card. Start is blocked while another sprint is active, with its
 * reason. Complete asks first, listing the open tickets and where they go, and does nothing on Cancel. After either
 * change focus goes to the chevron of the sprint that started, or of the group that received the open tickets. While
 * either request waits for the server, the sprint is busy and a second press does nothing.
 * @param {import('vue').MaybeRefOrGetter<{ code: string }>} sprint - The sprint.
 * @returns {{
 *   startReason: import('vue').ComputedRef<string>,
 *   busy: import('vue').ComputedRef<boolean>,
 *   start: () => Promise<void>,
 *   complete: () => Promise<void>,
 * }} Why the sprint cannot start (empty when it can), whether a start or completion is under way, and the two actions.
 */
export function useSprintActions(sprint) {
  const { active, completion, backlog } = usePlanningGroups();
  const writes = useSprintWrites();
  const { ask } = useConfirm();
  const { focusGroup } = usePlanningFocus();
  const { count } = useFormat();

  const startReason = computed(() => {
    const other = active.value;
    return other && other.code !== toValue(sprint).code ? `Complete ${other.code} first` : '';
  });
  const busy = computed(() => pending.value.includes(toValue(sprint).code));

  /**
   * Marks a sprint busy while its write runs, and clears the mark when the server has answered, whatever the answer.
   * @param {string} code - The sprint's code.
   * @param {() => Promise<object | null>} write - The request to send.
   * @returns {Promise<object | null>} What the write returned.
   */
  async function whilePending(code, write) {
    pending.value = [...pending.value, code];
    try {
      return await write();
    } finally {
      pending.value = pending.value.filter((c) => c !== code);
    }
  }

  async function start() {
    if (startReason.value || busy.value) return;
    const { code } = toValue(sprint);
    const saved = await whilePending(code, () => writes.start(code));
    if (saved) focusGroup(saved.code);
  }

  async function complete() {
    if (busy.value) return;
    const { code } = toValue(sprint);
    const { open, points, target } = completion(code);
    const where = target ? `${target.code} ${target.name}` : 'the backlog';
    const ok = await ask({
      title: `Complete ${code}?`,
      message: open.length
        ? `Move ${count(open.length, 'open ticket')} (${count(points, 'point')}) to ${where}`
        : 'Every ticket is done.',
      items: open.map((t) => ({ code: t.code, title: t.title, points: t.points ?? null })),
      action: 'Complete',
    });
    if (!ok || busy.value) return;
    const saved = await whilePending(code, () => writes.complete(code));
    if (saved) focusGroup(saved.moved?.[0]?.to || backlog.code);
  }

  return { startReason, busy, start, complete };
}
