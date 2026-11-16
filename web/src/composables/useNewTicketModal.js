import { computed, effectScope, ref, watch } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useFieldMenus } from '@/composables/useFieldMenus.js';
import { useMeta } from '@/composables/useMeta.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useSprints } from '@/composables/useSprints.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';

const blank = () => ({ title: '', type: 'feature', priority: 'Medium', assignee: '', points: '', sprint: '' });

// The lane the New ticket modal creates in and its fields, shared by the lane's button and the modal.
const column = ref('');
const form = ref(blank());
const error = ref('');
const pointsError = ref('');
// True while a create is in flight, so a second submit cannot make a second ticket.
const isBusy = ref(false);
// The watchers are shared by every caller, so they run once, in a scope no component owns.
/** @type {import('vue').EffectScope | undefined} */
let scope;

/** Creates the watchers, once, inside the detached scope: a refusal of the title or the points goes away as soon as that field changes. */
const wire = () => {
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
};

/**
 * Provides the New ticket modal: opening it for a lane, the menus of its fields and creating the ticket, which then
 * opens in the drawer over the page showing. A component calls this in its setup, where the router is available.
 * The lane and the fields are shared by the lane's button and the modal.
 *
 * @returns {{
 *   isOpen: import('vue').ComputedRef<boolean>,
 *   title: import('vue').ComputedRef<string>,
 *   column: import('vue').Ref<string>,
 *   form: import('vue').Ref<{ title: string, type: string, priority: string, assignee: string, points: string, sprint: string }>,
 *   error: import('vue').Ref<string>,
 *   pointsError: import('vue').Ref<string>,
 *   isBusy: import('vue').Ref<boolean>,
 *   menus: import('vue').ComputedRef<{ type: import('@/composables/useDropMenu.js').MenuItem[], priority: import('@/composables/useDropMenu.js').MenuItem[], lane: import('@/composables/useDropMenu.js').MenuItem[], assignee: import('@/composables/useDropMenu.js').MenuItem[], sprint: import('@/composables/useDropMenu.js').MenuItem[] }>,
 *   chosen: (field: string) => string,
 *   pick: (field: string, key: string) => void,
 *   isDisabled: (field: string) => boolean,
 *   open: (name: string) => void,
 *   close: () => void,
 *   submit: () => Promise<void>,
 * }} Whether the modal is open, its title, the lane the ticket is created in, the form's fields, the refusal of the
 *   title, the refusal of the points, whether a create is in flight (a second submit makes no second ticket), the items
 *   of each field's menu, the function that returns the label of the chosen item of a menu, the function that applies a
 *   menu choice (an epic clears the sprint), the function that tells whether a field is disabled (the Sprint field is,
 *   while the type is epic), the function that opens the modal for a lane (the first shown lane when that lane is not
 *   shown), the function that closes it, and the function that creates the ticket.
 */
export const useNewTicketModal = () => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }
  const { open: openTicket } = useTicketRoute();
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
    if (field === 'type' && key === 'epic') form.value.sprint = '';
  };

  // An epic cannot join a sprint, so its Sprint field is disabled.
  const isDisabled = (field) => field === 'sprint' && form.value.type === 'epic';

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
      error.value = 'Title is required';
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
      openTicket(saved.code);
    } finally {
      isBusy.value = false;
    }
  };

  return {
    isOpen,
    title,
    column,
    form,
    error,
    pointsError,
    isBusy,
    menus,
    chosen,
    pick,
    isDisabled,
    open,
    close,
    submit,
  };
};
