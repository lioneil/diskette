// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('vue-router', () => ({
  useRoute: () => ({ path: '/board', params: {}, query: {} }),
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock('@/composables/useSprints.js', async () => {
  const { ref } = await import('vue');
  return { useSprints: () => ({ sprints: ref([]), loadSprints: vi.fn() }) };
});

vi.mock('@/composables/useBoard.js', async () => {
  const { ref } = await import('vue');
  return {
    useBoard: () => ({
      columns: ref([{ name: 'todo', hidden: false }]),
      tickets: ref([]),
      columnDot: () => 'gray',
      columnTitle: (name) => name,
    }),
  };
});

let app;
let root;

// Mounts the open modal with fresh modules, with the meta the project loaded.
async function mount(meta) {
  vi.resetModules();
  (await import('@/composables/useMeta.js')).useMeta().meta.value = meta;
  const { useNewTicketModal } = await import('@/composables/useNewTicketModal.js');
  const NewTicketModal = (await import('@/components/board/NewTicketModal.vue')).default;
  useNewTicketModal().open('todo');
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(NewTicketModal) });
  app.directive('autofocus', {});
  app.mount(root);
  await nextTick();
}

// The ids of the select fields in the last row of the form, which holds Epic.
const lastRow = () => {
  const ids = [...document.querySelectorAll('[id^="nt-"][id$="-value"]')].map((el) => el.id);
  const epic = ids.indexOf('nt-parent-value');
  return ids.slice(epic);
};

describe('NewTicketModal Key field', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
    document.body.innerHTML = '';
  });

  it('puts Key after Epic in the last row with several keys', async () => {
    await mount({ key: 'DEV', keys: ['DEV', 'ABC'] });
    expect(lastRow()).toEqual(['nt-parent-value', 'nt-key-value']);
    const key = document.getElementById('nt-key-value');
    expect(document.getElementById('nt-key-value-label').textContent).toBe('Key');
    expect(key.textContent).toContain('DEV');
  });

  it('leaves Epic alone in its row with one key', async () => {
    await mount({ key: 'DEV', keys: ['DEV'] });
    expect(document.getElementById('nt-key-value')).toBeNull();
    expect(lastRow()).toEqual(['nt-parent-value']);
  });
});

describe('NewTicketModal Sprint field', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
    document.body.innerHTML = '';
  });

  const labels = () => [...document.querySelectorAll('[id^="nt-"][id$="-value-label"]')].map((el) => el.textContent);

  it('leaves the Sprint field out while sprints are off', async () => {
    await mount({ key: 'DEV', keys: ['DEV'], sprints: false });
    expect(labels()).not.toContain('Sprint');
    expect(document.querySelector('input[type="number"]')).not.toBeNull();
    expect(document.body.textContent).toContain('Points');
    expect(labels()).toContain('Epic');
  });

  it('shows the Sprint field with sprints on', async () => {
    await mount({ key: 'DEV', keys: ['DEV'] });
    expect(labels()).toContain('Sprint');
  });
});

describe('NewTicketModal Points row', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
    document.body.innerHTML = '';
  });

  // The grid row holding the Points field, the nearest ancestor that sets the phone template.
  const pointsRow = () => document.querySelector('input[type="number"]').closest('.grid-phone-template');

  it('gives Points its own row while sprints are off', async () => {
    await mount({ key: 'DEV', keys: ['DEV'], sprints: false });
    expect(pointsRow().children).toHaveLength(1);
    expect(pointsRow().classList).toContain('grid-columns-1');
  });

  it('pairs Points with Sprint in one row with sprints on', async () => {
    await mount({ key: 'DEV', keys: ['DEV'] });
    expect(pointsRow().children).toHaveLength(2);
    expect(pointsRow().classList).toContain('grid-columns-2');
  });
});

describe('NewTicketModal search fields', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
    document.body.innerHTML = '';
  });

  // The names of the search fields drawn by opening the select with the id in a freshly mounted modal.
  async function fieldsOf(id) {
    window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    await mount({ key: 'DEV', keys: ['DEV', 'ABC'], sprints: true, team: [{ username: 'ada', name: 'Ada' }] });
    document.getElementById(id).click();
    await nextTick();
    await nextTick();
    const names = [...document.body.querySelectorAll('input[aria-label^="Search"]')].map((i) =>
      i.getAttribute('aria-label'),
    );
    app.unmount();
    root.remove();
    document.body.innerHTML = '';
    return names;
  }

  it('gives the Assignee and Epic selects a search field and no other select', async () => {
    expect(await fieldsOf('nt-assignee-value')).toEqual(['Search assignees']);
    expect(await fieldsOf('nt-parent-value')).toEqual(['Search epics']);
    for (const field of ['type', 'priority', 'lane', 'sprint', 'key']) {
      expect(await fieldsOf(`nt-${field}-value`)).toEqual([]);
    }
  });
});
