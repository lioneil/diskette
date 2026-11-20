// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const route = await vi.hoisted(async () => {
  const { reactive } = await import('vue');
  return reactive({ path: '/board', params: { code: '' }, query: {} });
});
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push: vi.fn() }) }));

const columns = [{ name: 'todo' }, { name: 'done', resolved: true }, { name: 'archived', hidden: true }];
const ticket = (code, extra = {}) => ({
  code,
  title: code,
  column: 'todo',
  type: 'task',
  priority: 'Medium',
  assignee: '',
  path: `docs/dev/todo/${code}/${code}.md`,
  rank: code,
  ...extra,
});

let app;
let root;
let board;
let anchor;

async function open() {
  vi.resetModules();
  localStorage.clear();
  route.params.code = '';
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  useMeta().meta.value = { dir: '/w', columns, can_write: true, team: [{ handle: 'ana' }] };
  board = useBoard();
  board.tickets.value = [ticket('ABC-0001', { rank: 'a' }), ticket('ABC-0002', { rank: 'b' })];
  const { default: TicketContextMenu } = await import('@/components/ticket/TicketContextMenu.vue');
  const { useTicketContextMenu } = await import('@/composables/useTicketContextMenu.js');
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(TicketContextMenu) });
  app.mount(root);
  anchor = document.createElement('button');
  document.body.append(anchor);
  useTicketContextMenu().menuFor('ABC-0002').show(anchor, anchor);
  await vi.waitFor(() => expect(document.querySelector('[data-popover]')).not.toBeNull());
  await nextTick();
}

const popovers = () => document.querySelectorAll('[data-popover]');

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  app?.unmount();
  document.body.innerHTML = '';
});

describe('TicketContextMenu', () => {
  it("draws the writer's rows with the roles of the menu pattern", async () => {
    await open();
    const menu = document.querySelector('[role="menu"]');
    expect(menu).not.toBeNull();
    const rows = [...menu.querySelectorAll('[role="menuitem"]')];
    expect(rows.length).toBeGreaterThan(3);
    const moveTo = rows.find((r) => r.textContent.includes('Move to') && r.hasAttribute('aria-haspopup'));
    expect(moveTo.getAttribute('aria-haspopup')).toBe('menu');
    moveTo.focus();
    moveTo.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await vi.waitFor(() => expect(document.querySelectorAll('[role="menuitemradio"]').length).toBeGreaterThan(0));
    for (const r of document.querySelectorAll('[role="menuitemradio"]'))
      expect(r.hasAttribute('aria-checked')).toBe(true);
  });

  it('names the menu after the ticket it acts on', async () => {
    await open();
    expect(document.querySelector('[role="menu"]').getAttribute('aria-label')).toBe('Actions for ABC-0002');
  });

  it('draws the priority mark in the Priority submenu rows', async () => {
    await open();
    const row = [...document.querySelectorAll('[role="menuitem"]')].find((r) => r.textContent.trim() === 'Priority');
    row.focus();
    row.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await vi.waitFor(() => expect(document.querySelectorAll('[role="menuitemradio"]').length).toBeGreaterThan(0));
    const radios = [...document.querySelectorAll('[role="menuitemradio"]')];
    expect(radios.length).toBeGreaterThan(0);
    for (const r of radios) expect(r.querySelector('[data-component="PriorityMark"]')).not.toBeNull();
  });

  it('ticks the new priority when the ticket changes while the menu is open', async () => {
    await open();
    const row = [...document.querySelectorAll('[role="menuitem"]')].find((r) => r.textContent.trim() === 'Priority');
    row.focus();
    row.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await vi.waitFor(() => expect(document.querySelectorAll('[role="menuitemradio"]').length).toBeGreaterThan(0));
    const ticked = () =>
      [...document.querySelectorAll('[role="menuitemradio"][aria-checked="true"]')].map((r) => r.textContent.trim());
    expect(ticked()).toEqual([expect.stringContaining('Medium')]);
    board.tickets.value = board.tickets.value.map((t) => (t.code === 'ABC-0002' ? { ...t, priority: 'High' } : t));
    await nextTick();
    await nextTick();
    expect(ticked()).toEqual([expect.stringContaining('High')]);
  });

  it('closes when its ticket is deleted', async () => {
    await open();
    board.tickets.value = board.tickets.value.filter((t) => t.code !== 'ABC-0002');
    await nextTick();
    await vi.waitFor(() => expect(popovers().length).toBe(0));
  });

  it('closes when its ticket moves to a hidden lane', async () => {
    await open();
    board.tickets.value = board.tickets.value.map((t) => (t.code === 'ABC-0002' ? { ...t, column: 'archived' } : t));
    await nextTick();
    await vi.waitFor(() => expect(popovers().length).toBe(0));
  });

  it('closes when a ticket opens in the drawer', async () => {
    await open();
    route.params.code = 'ABC-0001';
    await nextTick();
    await vi.waitFor(() => expect(popovers().length).toBe(0));
  });
});
