import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useBoard } from '@/composables/useBoard.js';
import { useFieldMenus } from '@/composables/useFieldMenus.js';
import { useMeta } from '@/composables/useMeta.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useSprints } from '@/composables/useSprints.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';

const blank = () => ({ title: '', type: 'feature', priority: 'Medium', assignee: '', points: '', sprint: '' });

// The lane the New ticket modal creates in and its fields, shared by the lane's button and the modal.
const column = ref('');
const form = ref(blank());
const error = ref('');
const pointsError = ref('');
// True while a create is in flight, so a second submit cannot make a second ticket.
const isBusy = ref(false);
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
export const useNewTicketModal = () => {
  const router = useRouter();
  const overlay = useOverlay();
  const { meta } = useMeta();
  const { sprints, loadSprints } = useSprints();
  const { columns } = useBoard();
  const { typeItems, priorityItems, laneItems, assigneeItems, sprintItems } = useFieldMenus();
  const { create } = useTicketWrites();

  const isOpen = computed(() => overlay.active.value === 'new-ticket');
  const title = computed(() => 'New ticket');

  const menus = computed(() => ({
    type: typeItems(form.value.type),
    priority: priorityItems(form.value.priority),
    lane: laneItems(columns.value, column.value),
    assignee: assigneeItems(meta.value?.team ?? [], form.value.assignee),
    sprint: sprintItems(sprints.value, form.value.sprint),
  }));

  // The label of the chosen item of a menu, for its trigger.
  const chosen = (field) => menus.value[field].find((it) => it.checked)?.label ?? '';

  const pick = (field, key) => {
    if (field === 'lane') column.value = key;
    else form.value[field] = key;
  };

  // A lane that is not shown falls back to the first one that is.
  const open = (name) => {
    const shown = columns.value.filter((c) => !c.hidden);
    column.value = shown.some((c) => c.name === name) ? name : (shown[0]?.name ?? name);
    form.value = blank();
    error.value = '';
    loadSprints();
    overlay.open('new-ticket');
  };

  const close = () => overlay.close();

  const submit = async () => {
    if (isBusy.value) return;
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
    isBusy.value = true;
    try {
      const saved = await create(fields);
      if (!saved) return;
      close();
      router.push(`/board/${saved.code}`);
    } finally {
      isBusy.value = false;
    }
  };

  return { isOpen, title, column, form, error, pointsError, isBusy, menus, chosen, pick, open, close, submit };
};
