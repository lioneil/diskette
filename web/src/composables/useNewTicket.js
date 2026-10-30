import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useBoard } from '@/composables/useBoard.js';
import { useFormat } from '@/composables/useFormat.js';
import { useMeta } from '@/composables/useMeta.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useSprints } from '@/composables/useSprints.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';

const TYPES = ['feature', 'task', 'bug', 'epic'];
const PRIORITIES = ['Highest', 'High', 'Medium', 'Low', 'Lowest'];
const blank = () => ({ title: '', type: 'feature', priority: 'Medium', assignee: '', points: '', sprint: '' });

// The lane the New ticket modal creates in and its fields, shared by the lane's button and the modal.
const column = ref('');
const form = ref(blank());
const error = ref('');
const pointsError = ref('');
// True while a create is in flight, so a second submit cannot make a second ticket.
const busy = ref(false);
// A refusal of the title or the points goes away as soon as that field changes.
watch(
  () => form.value.title,
  () => {
    error.value = '';
  },
);
watch(
  () => form.value.points,
  () => {
    pointsError.value = '';
  },
);

// The New ticket modal: opening it for a lane, the menus of its fields and creating the ticket, which then opens in
// the drawer. A component calls this in its setup, where the router is available.
export function useNewTicket() {
  const router = useRouter();
  const overlay = useOverlay();
  const { meta } = useMeta();
  const { sprints, loadSprints } = useSprints();
  const { columnTitle } = useBoard();
  const { cap } = useFormat();
  const { create } = useTicketWrites();

  const isOpen = computed(() => overlay.active.value === 'new-ticket');
  const title = computed(() => `New ticket in ${columnTitle(column.value)}`);

  const mark = (items, current) => items.map((it) => ({ ...it, checked: it.key === current }));
  const menus = computed(() => ({
    type: mark(
      TYPES.map((key) => ({ key, label: cap(key) })),
      form.value.type,
    ),
    priority: mark(
      PRIORITIES.map((key) => ({ key, label: key })),
      form.value.priority,
    ),
    assignee: mark(
      [
        ...(meta.value?.team ?? [])
          .filter((m) => m.handle)
          .map((m) => ({ key: m.handle, label: m.handle, handle: m.handle })),
        { key: '', label: 'Unassigned', nobody: true },
      ],
      form.value.assignee,
    ),
    sprint: mark(
      [
        { key: '', label: 'No sprint' },
        ...sprints.value
          .filter((s) => s.state === 'planned' || s.state === 'active')
          .map((s) => ({ key: s.code, label: `${s.code} ${s.name}` })),
      ],
      form.value.sprint,
    ),
  }));

  // The label of the chosen item of a menu, for its trigger.
  const chosen = (field) => menus.value[field].find((it) => it.checked)?.label ?? '';

  function pick(field, key) {
    form.value[field] = key;
  }

  function open(name) {
    column.value = name;
    form.value = blank();
    error.value = '';
    loadSprints();
    overlay.open('new-ticket');
  }

  const close = () => overlay.close();

  async function submit() {
    if (busy.value) return;
    const f = form.value;
    const text = f.title.trim();
    if (!text) {
      error.value = 'A ticket needs a title';
      return;
    }
    error.value = '';
    const points = String(f.points).trim();
    if (points !== '' && !/^\d+$/.test(points)) {
      pointsError.value = 'Points are a whole number';
      return;
    }
    pointsError.value = '';
    const fields = { title: text, type: f.type, priority: f.priority, column: column.value };
    if (f.assignee) fields.assignee = f.assignee;
    if (points !== '') fields.points = Number(points);
    if (f.sprint) fields.sprint = f.sprint;
    busy.value = true;
    try {
      const saved = await create(fields);
      if (!saved) return;
      close();
      router.push(`/board/${saved.code}`);
    } finally {
      busy.value = false;
    }
  }

  return { isOpen, title, column, form, error, pointsError, busy, menus, chosen, pick, open, close, submit };
}
