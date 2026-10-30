import { computed, ref, watch } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useFormat } from '@/composables/useFormat.js';
import { useMeta } from '@/composables/useMeta.js';
import { useSprints } from '@/composables/useSprints.js';

const TYPES = ['feature', 'task', 'bug', 'epic'];
const PRIORITIES = ['Highest', 'High', 'Medium', 'Low', 'Lowest'];
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const VOWELS = ['a', 'e', 'i', 'o', 'u'];
const article = (word) => (VOWELS.includes(word[0]) ? 'an' : 'a');

// What the drawer's field controls do. ticket returns the open ticket and writes is the store bound to it. menus holds
// the items of each menu, pick(field, key) applies a choice, and draft holds the text of the points, due date and
// label fields, which follow the ticket and are put back when a change is not sent.
export function useTicketFields(ticket, writes) {
  const { meta, canWrite } = useMeta();
  const { tickets, columnTitle } = useBoard();
  const { sprints, loadSprints } = useSprints();
  const { cap } = useFormat();

  loadSprints();

  const draft = ref({ points: '', due: '', label: '' });
  watch(
    () => [ticket().code, ticket().points, ticket().due],
    () => {
      draft.value.points = ticket().points == null ? '' : String(ticket().points);
      draft.value.due = ticket().due || '';
    },
    { immediate: true },
  );

  const mark = (items, current) => items.map((it) => ({ ...it, checked: it.key === current }));

  const menus = computed(() => {
    const t = ticket();
    const openSprints = sprints.value.filter((s) => s.state === 'planned' || s.state === 'active');
    return {
      type: mark(
        TYPES.map((key) => ({ key, label: cap(key) })),
        t.type,
      ),
      priority: mark(
        PRIORITIES.map((key) => ({ key, label: key })),
        t.priority,
      ),
      column: mark(
        (meta.value?.columns ?? []).filter((c) => !c.hidden).map((c) => ({ key: c.name, label: columnTitle(c.name) })),
        t.column,
      ),
      assignee: mark(
        [
          ...(meta.value?.team ?? [])
            .filter((m) => m.handle)
            .map((m) => ({ key: m.handle, label: m.handle, handle: m.handle })),
          { key: '', label: 'Unassigned', nobody: true },
        ],
        t.assignee || '',
      ),
      sprint: mark(
        [{ key: '', label: 'No sprint' }, ...openSprints.map((s) => ({ key: s.code, label: `${s.code} ${s.name}` }))],
        t.sprint || '',
      ),
      parent: mark(
        [
          { key: '', label: 'No parent' },
          ...tickets.value
            .filter((x) => x.type === 'epic' && x.code !== t.code)
            .map((x) => ({ key: x.code, label: `${x.code} ${x.title}` })),
        ],
        t.parent || '',
      ),
    };
  });

  const SAID = {
    type: (code, key) => `${code} is now ${article(key)} ${key}`,
    priority: (code, key) => `${code} priority set to ${key}`,
    assignee: (code, key) => (key ? `${code} assigned to ${key}` : `${code} unassigned`),
    sprint: (code, key) => (key ? `${code} added to ${key}` : `${code} taken out of its sprint`),
    parent: (code, key) => (key ? `${code} parent set to ${key}` : `${code} has no parent`),
  };

  function pick(field, key) {
    const t = ticket();
    if (key === (t[field] || '')) return;
    if (field === 'column') writes.move(t.code, key, null);
    else writes.setFields(t.code, { [field]: key }, SAID[field](t.code, key));
  }

  function setPoints(text) {
    const t = ticket();
    const raw = String(text ?? '').trim();
    const n = /^\d+$/.test(raw) ? Number(raw) : null;
    if (n === null) draft.value.points = t.points == null ? '' : String(t.points);
    else if (n !== t.points)
      writes.setFields(t.code, { points: n }, `${t.code} set to ${n} ${n === 1 ? 'point' : 'points'}`);
  }

  function setDue(text) {
    const t = ticket();
    const value = String(text ?? '').trim();
    if (value !== '' && !DAY.test(value)) draft.value.due = t.due || '';
    else if (value !== (t.due || ''))
      writes.setFields(t.code, { due: value }, value ? `${t.code} due ${value}` : `${t.code} has no due date`);
  }

  function setLabels(labels) {
    const code = ticket().code;
    writes.setFields(
      code,
      { labels },
      labels.length ? `Labels of ${code} set to ${labels.join(', ')}` : `${code} has no labels`,
    );
  }

  function addLabel(text) {
    const labels = ticket().labels || [];
    const added = String(text ?? '')
      .split(',')
      .map((x) => x.trim().replace(/\s+/g, '-'))
      .filter((x) => x && !labels.includes(x));
    draft.value.label = '';
    if (added.length) setLabels([...labels, ...new Set(added)]);
  }

  function removeLabel(label) {
    const labels = ticket().labels || [];
    if (labels.includes(label)) setLabels(labels.filter((l) => l !== label));
  }

  return { canWrite, draft, menus, pick, setPoints, setDue, addLabel, removeLabel };
}
