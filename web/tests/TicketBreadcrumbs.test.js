// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/composables/useBoard.js', () => ({
  useBoard: () => ({
    tickets: { value: [{ code: 'DEV-0017', type: 'epic', title: 'Plan sprints' }] },
    columnTitle: (c) => c,
    columnDot: () => '',
  }),
}));
vi.mock('@/composables/useSprints.js', () => ({
  useSprints: () => ({
    sprints: { value: [{ code: 'SPRINT-0004', name: 'Epics', state: 'active' }] },
    active: { value: { code: 'SPRINT-0004', name: 'Epics', state: 'active' } },
    loadSprints: () => {},
  }),
}));
vi.mock('@/composables/useTicketRoute.js', () => ({ useTicketRoute: () => ({ open: () => {} }) }));
vi.mock('vue-router', () => ({ useRouter: () => ({ push: () => {} }) }));
const save = vi.hoisted(() => ({ pick: vi.fn(), step: vi.fn(), flushStep: vi.fn() }));
vi.mock('@/composables/useFieldSave.js', () => ({ useFieldSave: () => save }));

let app;
let root;
let exposed;

// Mounts the breadcrumbs of a ticket with the given fields, with write access unless canWrite is false and with
// sprints on unless sprints is false.
async function mount(fields, canWrite = true, sprints = true) {
  vi.resetModules();
  window.matchMedia = () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} });
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = { dir: '/work/a', can_write: canWrite, sprints, columns: [], team: [] };
  const TicketBreadcrumbs = (await import('@/components/ticket/TicketBreadcrumbs.vue')).default;
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({
    render: () =>
      h(TicketBreadcrumbs, {
        ref: (instance) => (exposed = instance),
        ticket: { code: 'DEV-0063', type: 'feature', ...fields },
        writes: {},
        copy: async () => true,
      }),
  });
  app.mount(root);
  await nextTick();
  return root.querySelector('nav[aria-label="Ticket location"]');
}

const crumbs = (nav) => [...nav.querySelectorAll('li')];
const separators = (nav) => nav.querySelectorAll('.ticket-breadcrumbs-separator');

describe('the ticket breadcrumbs', () => {
  afterEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = '';
    app?.unmount();
    root?.remove();
    app = null;
  });

  it('shows only the glyph, the code and the copy button for an epic', async () => {
    const nav = await mount({ code: 'DEV-0017', type: 'epic' });
    expect(nav.textContent.trim()).toBe('DEV-0017');
    expect(nav.querySelector('button[aria-label="Copy the ticket code"]')).not.toBeNull();
    expect(nav.textContent).not.toContain('No epic');
    expect(nav.textContent).not.toContain('No sprint');
    expect(crumbs(nav)).toHaveLength(1);
    expect(separators(nav)).toHaveLength(0);
  });

  it('shows no sprint crumb for an epic whose file holds a sprint', async () => {
    const nav = await mount({ code: 'DEV-0017', type: 'epic', sprint: 'SPRINT-0004' });
    expect(nav.textContent).not.toContain('SPRINT-0004');
    expect(separators(nav)).toHaveLength(0);
  });

  it('keeps the epic and sprint crumbs for a ticket', async () => {
    const nav = await mount({ type: 'feature', parent: 'DEV-0017', sprint: 'SPRINT-0004' });
    const text = nav.textContent;
    expect(text.indexOf('DEV-0017')).toBeGreaterThan(-1);
    expect(text.indexOf('SPRINT-0004')).toBeGreaterThan(text.indexOf('DEV-0017'));
    expect(text.indexOf('DEV-0063')).toBeGreaterThan(text.indexOf('SPRINT-0004'));
    expect(separators(nav)).toHaveLength(2);
  });

  it('leaves the Sprint crumb out while sprints are off', async () => {
    const nav = await mount({ type: 'feature', parent: 'DEV-0017', sprint: 'SPRINT-0004' }, true, false);
    expect(nav.textContent).not.toContain('SPRINT-0004');
    expect(nav.textContent).not.toContain('No sprint');
    expect(nav.textContent).toContain('DEV-0017');
    expect(nav.textContent).toContain('DEV-0063');
    app.unmount();
    root.remove();
    const bare = await mount({ type: 'feature' }, true, false);
    expect(bare.textContent).not.toContain('No sprint');
  });

  it('keeps one separator between the Epic crumb and the code', async () => {
    const off = await mount({ type: 'feature', parent: 'DEV-0017' }, true, false);
    expect(separators(off)).toHaveLength(1);
    app.unmount();
    root.remove();
    const on = await mount({ type: 'feature', parent: 'DEV-0017' });
    expect(separators(on)).toHaveLength(2);
  });

  it('opens nothing for the sprint crumb while sprints are off', async () => {
    await mount({ type: 'feature', sprint: 'SPRINT-0004' }, true, false);
    expect(() => exposed.open('sprint')).not.toThrow();
    await nextTick();
    expect(document.querySelector('[role="menu"]')).toBeNull();
  });

  it('keeps the unset crumbs for a ticket with no epic and no sprint', async () => {
    const nav = await mount({ type: 'feature' });
    expect(nav.textContent).toContain('No epic');
    expect(nav.textContent).toContain('No sprint');
  });

  it('makes the type glyph the type menu button', async () => {
    const nav = await mount({ type: 'bug' });
    const button = nav.querySelector('button[aria-label="Type: Bug"]');
    expect(button.getAttribute('title')).toBe('Type: Bug (T)');
    expect(button.getAttribute('aria-haspopup')).toBe('menu');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.getAttribute('aria-keyshortcuts')).toBe('T');
    const copy = nav.querySelector('button[aria-label="Copy the ticket code"]');
    expect(button.compareDocumentPosition(copy) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('keeps the code crumb the current page', async () => {
    const nav = await mount({ type: 'bug' });
    const current = nav.querySelector('li[aria-current="page"]');
    const code = current.querySelector('.ticket-breadcrumbs-code');
    expect(current.hasAttribute('aria-haspopup')).toBe(false);
    expect(code.tagName).not.toBe('BUTTON');
    expect(code.hasAttribute('aria-haspopup')).toBe(false);
    const popups = current.querySelectorAll('[aria-haspopup]');
    expect(popups).toHaveLength(1);
    expect(popups[0]).toBe(nav.querySelector('button[aria-label="Type: Bug"]'));
  });

  it('saves a type stepped with the arrow keys when focus leaves the breadcrumbs', async () => {
    const nav = await mount({ type: 'bug' });
    const button = nav.querySelector('button[aria-label="Type: Bug"]');
    button.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    await nextTick();
    expect(save.step).toHaveBeenCalledWith('type', 'task');
    nav.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    expect(save.flushStep).toHaveBeenCalled();
  });

  it('lists the four types in the type menu with the current one checked', async () => {
    const nav = await mount({ type: 'bug' });
    nav.querySelector('button[aria-label="Type: Bug"]').click();
    await nextTick();
    const items = [...document.querySelectorAll('[role="menuitemradio"]')];
    expect(items.map((item) => item.textContent.trim())).toEqual(['Feature', 'Task', 'Bug', 'Epic']);
    expect(items.map((item) => item.getAttribute('aria-checked'))).toEqual(['false', 'false', 'true', 'false']);
  });

  it('draws a plain named glyph for a viewer', async () => {
    const nav = await mount({ type: 'bug' }, false);
    expect(nav.querySelector('button[aria-label^="Type:"]')).toBeNull();
    expect(nav.querySelector('[role="img"][aria-label="Type: Bug"]').getAttribute('title')).toBe('Type: Bug');
  });

  it('gives an epic the type menu', async () => {
    const nav = await mount({ code: 'DEV-0017', type: 'epic' });
    expect(nav.querySelector('button[aria-label="Type: Epic"]')).not.toBeNull();
  });

  it('opens the epic menu with a field named Search epics', async () => {
    const nav = await mount({ type: 'feature' });
    nav.querySelector('[data-field="epic"]').click();
    await nextTick();
    await nextTick();
    expect(document.body.querySelector('input[aria-label="Search epics"]')).not.toBeNull();
  });

  it('opens the sprint menu with no field', async () => {
    const nav = await mount({ type: 'feature' });
    nav.querySelector('[data-field="sprint"]').click();
    await nextTick();
    await nextTick();
    expect(document.body.querySelector('[role="menu"]')).not.toBeNull();
    expect(document.body.querySelector('input[aria-label^="Search"]')).toBeNull();
  });
});
