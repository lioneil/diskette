import { computed, effectScope, ref, watch } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBoard } from '@/composables/useBoard.js';
import { useFieldMenus } from '@/composables/useFieldMenus.js';
import { useMeta } from '@/composables/useMeta.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useSprints } from '@/composables/useSprints.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';

const blank = () => ({
  title: '',
  type: 'feature',
  priority: 'Medium',
  assignee: '',
  points: '',
  sprint: '',
  parent: '',
  key: '',
});

// The lane the New ticket modal creates in and its fields, shared by the lane's button and the modal.
const column = ref('');
const form = ref(blank());
const error = ref('');
const pointsError = ref('');
// The fields the last open's preset names; they cannot be changed in the modal.
const fixed = ref(/** @type {string[]} */ ([]));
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
 * opens in the drawer over the page showing, unless the epic the preset fixed is the ticket the drawer shows: then the
 * drawer stays on that epic and a toast and an announcement name the new ticket. A component calls this in its setup,
 * where the router is available. The lane and the fields are shared by the lane's button and the modal. A preset passed
 * to open fixes the fields it names: they start at the preset's values and are disabled until the next open. An empty
 * sprint in the preset fixes the sprint at No sprint, and a parent fixes the epic.
 *
 * @returns {{
 *   isOpen: import('vue').ComputedRef<boolean>,
 *   title: import('vue').ComputedRef<string>,
 *   column: import('vue').Ref<string>,
 *   form: import('vue').Ref<{ title: string, type: string, priority: string, assignee: string, points: string, sprint: string, parent: string, key: string }>,
 *   error: import('vue').Ref<string>,
 *   pointsError: import('vue').Ref<string>,
 *   isBusy: import('vue').Ref<boolean>,
 *   menus: import('vue').ComputedRef<{ type: import('@/composables/useDropMenu.js').MenuItem[], priority: import('@/composables/useDropMenu.js').MenuItem[], lane: import('@/composables/useDropMenu.js').MenuItem[], assignee: import('@/composables/useDropMenu.js').MenuItem[], sprint: import('@/composables/useDropMenu.js').MenuItem[], parent: import('@/composables/useDropMenu.js').MenuItem[], key: import('@/composables/useDropMenu.js').MenuItem[] }>,
 *   hasSeveralKeys: import('vue').ComputedRef<boolean>,
 *   chosen: (field: string) => string,
 *   pick: (field: string, key: string) => void,
 *   isDisabled: (field: string) => boolean,
 *   open: (name: string, preset?: { type?: string, priority?: string, assignee?: string, points?: string, sprint?: string, parent?: string }) => void,
 *   close: () => void,
 *   submit: () => Promise<void>,
 * }} Whether the modal is open, its title (New epic while the type is fixed to epic), the lane the ticket is created
 *   in, the form's fields, the refusal of the title, the refusal of the points, whether a create is in flight (a
 *   second submit makes no second ticket), the items of each field's menu (the Epic item of the type menu is disabled
 *   while the sprint or the epic is fixed, and the epic menu adds a fixed epic the board does not list), the function
 *   that returns the label of the chosen item of a menu, the function that applies a menu choice (an epic clears the
 *   sprint and the parent), the function that tells whether a field is disabled (the Sprint and Epic fields are,
 *   while the type is epic, and any field the preset names is), the function that opens the modal for a lane (the
 *   first shown lane when that lane is not shown) with an optional preset of fields to start with and fix, the
 *   function that closes it, and the function that creates the ticket (it leaves the drawer on the epic when the epic
 *   was fixed by the preset and is the open ticket, else it opens the new ticket). The key menu lists the project's
 *   keys, the chosen one checked; it starts at the default key on every open, and `hasSeveralKeys` is true when the
 *   project has more than one key, the only time the form sends a key.
 */
export const useNewTicketModal = () => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }
  const { open: openTicket, code: openCode } = useTicketRoute();
  const { announce } = useAnnounce();
  const overlay = useOverlay();
  const { meta } = useMeta();
  const { sprints, loadSprints } = useSprints();
  const { columns, tickets } = useBoard();
  const { mark, typeItems, priorityItems, laneItems, assigneeItems, sprintItems, epicItems } = useFieldMenus();
  const { create } = useTicketWrites();

  const isOpen = computed(() => overlay.active.value === 'new-ticket');
  const title = computed(() =>
    fixed.value.includes('type') && form.value.type === 'epic' ? 'New epic' : 'New ticket',
  );

  // The epics, with a fixed epic the board does not list (one in a hidden column) added as the checked item.
  const parentItems = () => {
    const items = epicItems(tickets.value, form.value.parent);
    const code = form.value.parent;
    return code && !items.some((it) => it.key === code) ? [{ key: code, label: code, checked: true }, ...items] : items;
  };

  const menus = computed(() => ({
    type: typeItems(form.value.type).map((it) => {
      if (it.key !== 'epic') return it;
      if (fixed.value.includes('parent')) {
        return { ...it, disabled: true, hint: 'An epic cannot be filed under an epic' };
      }
      return fixed.value.includes('sprint') ? { ...it, disabled: true } : it;
    }),
    priority: priorityItems(form.value.priority),
    lane: laneItems(columns.value, column.value),
    assignee: assigneeItems(meta.value?.team ?? [], form.value.assignee),
    sprint: sprintItems(sprints.value, form.value.sprint),
    parent: parentItems(),
    key: mark(
      (meta.value?.keys ?? []).map((k) => ({ key: k, label: k })),
      form.value.key,
    ),
  }));

  const hasSeveralKeys = computed(() => (meta.value?.keys?.length ?? 0) > 1);

  // The label of the chosen item of a menu, for its trigger.
  const chosen = (field) => menus.value[field].find((it) => it.checked)?.label ?? '';

  const pick = (field, key) => {
    if (field === 'lane') column.value = key;
    else form.value[field] = key;
    if (field === 'type' && key === 'epic') {
      form.value.sprint = '';
      form.value.parent = '';
    }
  };

  // An epic cannot join a sprint or have a parent, so its Sprint and Epic fields are disabled; so is any field the preset named.
  const isDisabled = (field) =>
    ((field === 'sprint' || field === 'parent') && form.value.type === 'epic') || fixed.value.includes(field);

  // A lane that is not shown falls back to the first one that is.
  const open = (name, preset = {}) => {
    const shown = columns.value.filter((c) => !c.hidden);
    column.value = shown.some((c) => c.name === name) ? name : (shown[0]?.name ?? name);
    form.value = { ...blank(), key: meta.value?.key ?? '', ...preset };
    fixed.value = Object.keys(preset);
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
    if (f.parent) fields.parent = f.parent;
    if (hasSeveralKeys.value) fields.key = f.key;
    isBusy.value = true;
    try {
      // A create from the epic's own drawer leaves that epic open and says where the ticket went.
      const stay = fixed.value.includes('parent') && !!f.parent && openCode.value === f.parent;
      const said = (saved) => `${saved.code} added to ${f.parent}`;
      const saved = await create(fields, stay ? said : undefined);
      if (!saved) return;
      close();
      if (stay) announce(said(saved));
      else openTicket(saved.code);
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
    hasSeveralKeys,
    chosen,
    pick,
    isDisabled,
    open,
    close,
    submit,
  };
};
