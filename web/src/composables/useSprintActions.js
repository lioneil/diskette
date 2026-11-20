import { computed, ref, toValue } from 'vue';
import IconCheckCheck from '@/components/icons/IconCheckCheck.vue';
import IconZap from '@/components/icons/IconZap.vue';
import IllustrationComplete from '@/components/illustrations/IllustrationComplete.vue';
import IllustrationSprints from '@/components/illustrations/IllustrationSprints.vue';
import { useConfirmDialog } from '@/composables/useConfirmDialog.js';
import { useFormat } from '@/composables/useFormat.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningFocus } from '@/composables/usePlanningFocus.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { useSprintDays } from '@/composables/useSprintDays.js';
import { useSprintWrites } from '@/composables/useSprintWrites.js';

// The sprints with a start or a completion waiting for the server's answer. A card's buttons and its menu share it, so
// a second press while the first is under way does nothing.
/** @type {import('vue').Ref<string[]>} */
const pending = ref([]);

/**
 * The Start and Complete buttons of a sprint's card. Start is blocked while another sprint is active, and when the
 * sprint has no start and ends before the server's today, with its reason. Both ask first and do nothing on Cancel.
 * Start shows the sprint's dates, length and tickets, with the dates the server fills in when they are unset, counted
 * from the server's today, which a press fetches again. Complete lists the open tickets and where they go. After either
 * change focus goes to the chevron of the sprint that started, or of the group that received the open tickets. While
 * either request waits for the server, the sprint is busy and a second press does nothing.
 *
 * @param {import('vue').MaybeRefOrGetter<import('@/api/sprints.js').Sprint>} sprint - The sprint.
 * @returns {{
 *   startReason: import('vue').ComputedRef<string>,
 *   busy: import('vue').ComputedRef<boolean>,
 *   start: () => Promise<void>,
 *   complete: () => Promise<void>,
 * }} Why the sprint cannot start (empty when it can), whether a start or completion is under way, and the two actions.
 */
export const useSprintActions = (sprint) => {
  const { active, completion, backlog, rowsFor, tally } = usePlanningGroups();
  const writes = useSprintWrites();
  const { ask } = useConfirmDialog();
  const { focusGroup } = usePlanningFocus();
  const { count } = useFormat();
  const { todayISO, addDays, daysBetween, shortDate } = useSprintDays();
  const { meta, loadMeta } = useMeta();

  // The server's date, with the browser's while the meta has none.
  const today = () => meta.value?.today || todayISO();

  const startReason = computed(() => {
    const planned = toValue(sprint);
    const other = active.value;
    if (other && other.code !== planned.code) return `Complete ${other.code} first`;
    if (!planned.start && planned.end && daysBetween(today(), planned.end) < 0) return 'Ends before it starts';
    return '';
  });
  const busy = computed(() => pending.value.includes(toValue(sprint).code));

  /**
   * Marks a sprint busy while its write runs, and clears the mark when the server has answered, whatever the answer.
   *
   * @param {string} code - The sprint's code.
   * @param {() => Promise<object | null>} write - The request to send.
   * @returns {Promise<object | null>} What the write returned.
   */
  const whilePending = async (code, write) => {
    pending.value = [...pending.value, code];
    try {
      return await write();
    } finally {
      pending.value = pending.value.filter((c) => c !== code);
    }
  };

  /**
   * The dates, length and scope a start will record, as the panel's facts. An unset start is today and an unset end is
   * two weeks on, both ends counted, as the server fills them, with today the server's.
   *
   * @param {{ start?: string, end?: string }} planned - The sprint.
   * @param {string} scope - The tally of its tickets.
   * @returns {{ label: string, value: string, note?: string }[]} The facts.
   */
  const startFacts = (planned, scope) => {
    const now = today();
    const first = planned.start || now;
    const last = planned.end || addDays(first, 13);
    const length = daysBetween(first, last) + 1;
    const ahead = daysBetween(now, first);
    let note;
    if (!planned.start) note = 'Set when it starts';
    else if (ahead > 0) note = `Begins in ${count(ahead, 'day')}`;
    return [
      { label: 'Dates', value: `${shortDate(first)} to ${shortDate(last)}`, ...(note && { note }) },
      { label: 'Length', value: count(length, 'day') },
      { label: 'Scope', value: scope },
    ];
  };

  const start = async () => {
    if (startReason.value || busy.value) return;
    await loadMeta(true).catch(() => {});
    if (startReason.value || busy.value) return;
    const planned = toValue(sprint);
    const { code } = planned;
    const rows = rowsFor(planned);
    const scope = tally(rows);
    const ok = await ask({
      art: IllustrationSprints,
      icon: IconZap,
      title: `Start ${code}?`,
      message: `It becomes the active sprint, committed to ${rows.length ? scope : 'no tickets'}.`,
      items: rows.map((t) => ({ code: t.code, title: t.title, points: t.points ?? null })),
      subject: {
        name: planned.name,
        badges: [code, 'Planned'],
        text: planned.goal || '',
        facts: startFacts(planned, scope),
        empty: 'No tickets yet. Tickets added after the start count as added scope.',
        listLabel: 'Tickets it commits to',
      },
      action: 'Start sprint',
    });
    if (!ok || busy.value || startReason.value) return;
    const saved = await whilePending(code, () => writes.start(code));
    if (saved) focusGroup(saved.code);
  };

  const complete = async () => {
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
      art: IllustrationComplete,
      icon: IconCheckCheck,
      action: 'Complete sprint',
    });
    if (!ok || busy.value) return;
    const saved = await whilePending(code, () => writes.complete(code));
    if (saved) focusGroup(saved.moved?.[0]?.to || backlog.code);
  };

  return { startReason, busy, start, complete };
};
