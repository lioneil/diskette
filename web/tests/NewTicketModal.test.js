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
