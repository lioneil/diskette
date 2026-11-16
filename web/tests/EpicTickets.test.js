// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

const openTicket = vi.hoisted(() => vi.fn());
const openModal = vi.hoisted(() => vi.fn());
vi.mock('@/composables/useTicketRoute.js', () => ({ useTicketRoute: () => ({ open: openTicket }) }));
vi.mock('@/composables/useNewTicketModal.js', () => ({ useNewTicketModal: () => ({ open: openModal }) }));

let app;
let root;
let collapse;

const epic = { code: 'E-1', title: 'Plan sprints', type: 'epic', column: 'todo' };
const task = (code, extra = {}) => ({
  code,
  title: `Task ${code}`,
  column: 'todo',
  type: 'task',
  parent: 'E-1',
  points: 3,
  ...extra,
});

const tickets = () => [
  epic,
  task('T-1', { column: 'done', points: 5, rank: 1 }),
  task('T-2', { column: 'done', points: 3, rank: 2 }),
  task('T-3', { points: 5, rank: 3, type: 'bug' }),
  task('T-4', { points: 2, rank: 4 }),
  task('T-5', { points: 2, rank: 5 }),
];

// Mounts the section for E-1 on a fresh project, with the modules freshly loaded.
async function mount({ all = tickets(), writable = true } = {}) {
  vi.resetModules();
  localStorage.clear();
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = {
    dir: '/work/a',
    can_write: true,
    columns: [{ name: 'todo' }, { name: 'done', resolved: true }],
    team: [],
  };
  const { useBoard } = await import('@/composables/useBoard.js');
  useBoard().tickets.value = all;
  collapse = (await import('@/composables/useDrawerCollapse.js')).useDrawerCollapse();
  const EpicTickets = (await import('@/components/ticket/EpicTickets.vue')).default;
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(EpicTickets, { epic, writable }) });
  app.mount(root);
  await nextTick();
}

const squash = (el) => el.textContent.replace(/\s+/g, ' ').trim();
const rowButtons = () => [...root.querySelectorAll('[data-epic-ticket]')];
const add = () => root.querySelector('button[aria-label="Add a ticket to E-1"]');
const toggle = () => root.querySelector('button[aria-controls="drawer-section-tickets"]');
const region = () => root.querySelector('#drawer-section-tickets');

describe('EpicTickets', () => {
  afterEach(() => {
    openTicket.mockReset();
    openModal.mockReset();
    app?.unmount();
    root?.remove();
  });

  it('heads the section with the count and the progress line', async () => {
    await mount();
    expect(squash(toggle())).toBe('Tickets 5');
    expect(squash(region())).toContain('2 of 5 tickets done, 8 of 17 points');
    const bars = root.querySelectorAll('[role="progressbar"]');
    expect(bars.length).toBe(1);
    expect(bars[0].getAttribute('aria-hidden')).toBe('true');
  });

  it('bolds the done count and the done points of the progress line', async () => {
    await mount();
    const bold = [...region().querySelectorAll('.epic-counts-number')].map((el) => el.textContent.trim());
    expect(bold).toEqual(['2', '8']);
  });

  it('lists the open rows before the done rows, each with glyph, code, title, column name and points', async () => {
    await mount();
    expect(rowButtons().map((b) => b.dataset.epicTicket)).toEqual(['T-3', 'T-4', 'T-5', 'T-1', 'T-2']);
    const first = rowButtons()[0];
    expect(first.querySelector('svg')).not.toBeNull();
    expect(squash(first)).toContain('T-3');
    expect(squash(first)).toContain('Task T-3');
    expect(squash(first)).toContain('Todo');
    expect(first.querySelector('.badge').textContent).toBe('5');
    expect(squash(rowButtons()[3])).toContain('Done');
    expect(root.querySelector('[role="list"][aria-label="Tickets"]')).not.toBeNull();
  });

  it('reads the empty state', async () => {
    await mount({ all: [epic] });
    expect(squash(region())).toContain('No tickets in this epic yet.');
    expect(squash(region())).toContain('0 of 0 tickets done, 0 of 0 points');
    expect(root.querySelectorAll('li').length).toBe(0);
    expect(root.querySelectorAll('[role="progressbar"]').length).toBe(1);
  });

  it('shows the Add button for a writer, named and titled', async () => {
    await mount();
    expect(add()).not.toBeNull();
    expect(add().getAttribute('title')).toBe('Add');
    expect(squash(add())).toBe('Add');
  });

  it('leaves the Add button out when not writable', async () => {
    await mount({ writable: false });
    expect(add()).toBeNull();
    expect(rowButtons().filter((b) => b.getAttribute('tabindex') === '0').length).toBe(1);
  });

  it('opens the modal with the epic fixed when Add is pressed', async () => {
    await mount();
    add().click();
    expect(openModal).toHaveBeenCalledWith('', { parent: 'E-1' });
  });

  it('opens a ticket when its row is pressed', async () => {
    await mount();
    rowButtons()[1].click();
    expect(openTicket).toHaveBeenCalledWith('T-4');
  });

  it('gives the rows one Tab stop', async () => {
    await mount();
    const stops = rowButtons().filter((b) => b.getAttribute('tabindex') === '0');
    expect(stops.length).toBe(1);
    expect(stops[0].dataset.epicTicket).toBe('T-3');
    expect(rowButtons().filter((b) => b.getAttribute('tabindex') === '-1').length).toBe(4);
  });

  it('folds the line, the bar and the rows while collapsed and keeps the heading, the count and Add', async () => {
    await mount();
    collapse.toggle('tickets');
    await nextTick();
    expect(region().style.display).toBe('none');
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(squash(toggle())).toBe('Tickets 5');
    expect(add()).not.toBeNull();
    expect(region().contains(add())).toBe(false);
  });

  it('expands the section when Add is pressed on a collapsed one', async () => {
    await mount();
    collapse.toggle('tickets');
    await nextTick();
    add().click();
    await nextTick();
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(region().style.display).not.toBe('none');
    expect(openModal).toHaveBeenCalledWith('', { parent: 'E-1' });
  });
});
