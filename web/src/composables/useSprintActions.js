import { computed, toValue } from 'vue';
import { useConfirm } from '@/composables/useConfirm.js';
import { useFormat } from '@/composables/useFormat.js';
import { usePlanningFocus } from '@/composables/usePlanningFocus.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { useSprintWrites } from '@/composables/useSprintWrites.js';

/**
 * The Start and Complete buttons of a sprint's card. Start is blocked while another sprint is active, with its
 * reason. Complete asks first, listing the open tickets and where they go, and does nothing on Cancel. After either
 * change focus goes to the chevron of the sprint that started, or of the group that received the open tickets.
 * @param {import('vue').MaybeRefOrGetter<{ code: string }>} sprint - The sprint.
 * @returns {{
 *   startReason: import('vue').ComputedRef<string>,
 *   start: () => Promise<void>,
 *   complete: () => Promise<void>,
 * }} Why the sprint cannot start (empty when it can), and the two actions.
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

  async function start() {
    if (startReason.value) return;
    const saved = await writes.start(toValue(sprint).code);
    if (saved) focusGroup(saved.code);
  }

  async function complete() {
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
    if (!ok) return;
    const saved = await writes.complete(code);
    if (saved) focusGroup(saved.moved?.[0]?.to || backlog.code);
  }

  return { startReason, start, complete };
}
