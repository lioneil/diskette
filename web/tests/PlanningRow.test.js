// @vitest-environment happy-dom
import { createApp, h, nextTick, reactive } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

const open = vi.fn();
vi.mock('@/composables/useTicketRoute.js', () => ({ useTicketRoute: () => ({ open }) }));

let app;
let root;
let selection;

// Mounts a fresh row for the ticket, with the board's modules freshly loaded and the ticket in the backlog.
async function mount(ticket, props = {}) {
  vi.resetModules();
  open.mockClear();
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = {
    dir: '/work/a',
    can_write: true,
    columns: [{ name: 'todo' }],
    team: [{ handle: 'ana', name: 'Ana Maria Reyes', kind: 'human' }],
  };
  const { useBoard } = await import('@/composables/useBoard.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  useSprints().sprints.value = [{ code: 'SPRINT-0002', state: 'active' }];
  useSprints().isLoaded.value = true;
  useBoard().tickets.value = [ticket];
  await nextTick();
  const { usePlanningSelection } = await import('@/composables/usePlanningSelection.js');
  selection = usePlanningSelection();
  const PlanningRow = (await import('@/components/planning/PlanningRow.vue')).default;
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(PlanningRow, { ticket, ...props }) });
  app.mount(root);
  await nextTick();
}

// The text a screen reader reads from the row button: its content, with aria-hidden subtrees skipped.
function accessibleName() {
  const pieces = [];
  const walk = (node) => {
    if (node.nodeType === 3) {
      pieces.push(node.textContent);
    } else if (node.nodeType === 1 && node.getAttribute('aria-hidden') !== 'true') {
      node.childNodes.forEach(walk);
      pieces.push(' ');
    }
  };
  walk(root.querySelector('.planning-row-button'));
  return pieces.join(' ').replace(/\s+/g, ' ').trim();
}

const ticket = (extra) => ({ code: 'T-1', title: 'A title', column: 'todo', priority: 'high', ...extra });

describe('PlanningRow accessible name', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
  });

  it('names the type, the assignee in full and the points', async () => {
    await mount(ticket({ type: 'bug', assignee: 'ana', points: 3 }));
    expect(accessibleName()).toBe('Bug T-1 A title Todo high priority assigned to Ana Maria Reyes 3 points');
  });

  it('names an unassigned ticket and a single point', async () => {
    await mount(ticket({ type: 'feature', points: 1 }));
    expect(accessibleName()).toBe('Feature T-1 A title Todo high priority unassigned 1 point');
  });

  it('names an assignee the team does not have by handle and has no points text without points', async () => {
    await mount(ticket({ type: 'task', assignee: 'ghost' }));
    expect(accessibleName()).toBe('Task T-1 A title Todo high priority assigned to ghost');
  });

  it('names one label after the title', async () => {
    await mount(ticket({ type: 'bug', labels: ['web'] }));
    expect(accessibleName()).toBe('Bug T-1 A title label web Todo high priority unassigned');
  });

  it.each([
    [['web', 'cli'], 'labels web and cli'],
    [['web', 'cli', 'docs'], 'labels web, cli, and docs'],
  ])('names the labels %j as one phrase', async (labels, phrase) => {
    await mount(ticket({ type: 'bug', labels }));
    expect(accessibleName()).toBe(`Bug T-1 A title ${phrase} Todo high priority unassigned`);
  });

  it('names every label when some are hidden', async () => {
    await mount(ticket({ type: 'bug', labels: ['web', 'cli', 'docs', 'mcp', 'server'] }));
    expect(accessibleName()).toBe(
      'Bug T-1 A title labels web, cli, docs, mcp, and server Todo high priority unassigned',
    );
  });
});

describe('PlanningRow selection', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
  });

  const input = () => root.querySelector('input[type="checkbox"]');
  const button = () => root.querySelector('.planning-row-button');

  it('draws a checkbox before the row button and outside it for a selectable row', async () => {
    await mount(ticket({ type: 'bug' }), { selectable: true });
    expect(root.querySelectorAll('input[type="checkbox"]')).toHaveLength(1);
    expect(input().getAttribute('aria-label')).toBe('Select T-1');
    expect(input().getAttribute('tabindex')).toBe('-1');
    expect(button().contains(input())).toBe(false);
    expect(input().compareDocumentPosition(button()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('draws no checkbox element for a row that is not selectable', async () => {
    await mount(ticket({ type: 'bug' }), { selectable: false });
    expect(input()).toBeNull();
  });

  it('checks the box, tints the row and ends the name with selected once the ticket is toggled', async () => {
    await mount(ticket({ type: 'bug' }), { selectable: true });
    expect(root.querySelector('.planning-row-selected')).toBeNull();
    selection.toggle('T-1');
    await nextTick();
    expect(input().checked).toBe(true);
    expect(root.querySelector('[data-planning-row]').classList.contains('planning-row-selected')).toBe(true);
    expect(root.querySelector('[data-planning-row]').classList.contains('planning-row-selecting')).toBe(true);
    expect(accessibleName()).toBe('Bug T-1 A title Todo high priority unassigned selected');
  });

  it('toggles the ticket when the checkbox is clicked', async () => {
    await mount(ticket({ type: 'bug' }), { selectable: true });
    input().click();
    await nextTick();
    expect(selection.selected.value).toEqual(['T-1']);
  });

  // Shows a row for the last of three tickets that are all on the page.
  async function mountLastOfThree() {
    const last = ticket({ code: 'T-3', type: 'bug' });
    await mount(last, { selectable: true });
    const { useBoard } = await import('@/composables/useBoard.js');
    useBoard().tickets.value = [ticket({ code: 'T-1' }), ticket({ code: 'T-2' }), last];
    await nextTick();
  }

  it('selects every row from the last toggled one on a Shift click of the checkbox', async () => {
    await mountLastOfThree();
    selection.toggle('T-1');
    input().dispatchEvent(new MouseEvent('click', { shiftKey: true, bubbles: true, cancelable: true }));
    await nextTick();
    expect(selection.selected.value).toEqual(['T-1', 'T-2', 'T-3']);
    expect(input().checked).toBe(true);
  });

  it('keeps the box checked on a Shift click of a row that is already selected', async () => {
    await mountLastOfThree();
    selection.toggle('T-3');
    await nextTick();
    input().dispatchEvent(new MouseEvent('click', { shiftKey: true, bubbles: true, cancelable: true }));
    await nextTick();
    expect(selection.selected.value).toEqual(['T-3']);
    expect(input().checked).toBe(true);
  });

  it('toggles only its own row on a plain click of the checkbox, and sets the range anchor', async () => {
    await mountLastOfThree();
    selection.toggle('T-1');
    input().click();
    await nextTick();
    expect(selection.selected.value).toEqual(['T-1', 'T-3']);
    input().click();
    await nextTick();
    expect(selection.selected.value).toEqual(['T-1']);
    expect(input().checked).toBe(false);
    expect(open).not.toHaveBeenCalled();
  });

  it('disables the checkbox while a batch moves the selection, and enables it after', async () => {
    await mount(ticket({ type: 'bug' }), { selectable: true });
    const { usePlanningBatchMoves } = await import('@/composables/usePlanningBatchMoves.js');
    const { progress } = usePlanningBatchMoves();
    expect(input().disabled).toBe(false);
    progress.value = { done: 1, total: 2 };
    await nextTick();
    expect(input().disabled).toBe(true);
    progress.value = null;
    await nextTick();
    expect(input().disabled).toBe(false);
  });

  it('toggles on a Ctrl click of the row button and does not open the ticket', async () => {
    await mount(ticket({ type: 'bug' }), { selectable: true });
    button().dispatchEvent(new MouseEvent('click', { ctrlKey: true, bubbles: true }));
    await nextTick();
    expect(selection.selected.value).toEqual(['T-1']);
    expect(open).not.toHaveBeenCalled();
  });

  it('opens the ticket on a plain click', async () => {
    await mount(ticket({ type: 'bug' }), { selectable: true });
    button().click();
    expect(open).toHaveBeenCalledWith('T-1');
    expect(selection.count.value).toBe(0);
  });
});

describe('PlanningRow labels', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
  });

  it.each([[{ labels: [] }], [{}]])('has no label phrase, chips or labelled grid for %j', async (extra) => {
    await mount(ticket({ type: 'bug', ...extra }));
    expect(accessibleName()).toBe('Bug T-1 A title Todo high priority unassigned');
    expect(root.querySelectorAll('.chip').length).toBe(0);
    expect(root.querySelector('.planning-row-labels')).toBeNull();
    expect(root.querySelector('.planning-row-grid-labelled')).toBeNull();
  });

  const chipTexts = () => [...root.querySelectorAll('.planning-row-labels > *')].map((c) => c.textContent.trim());

  it('draws three labels and no count for three labels', async () => {
    await mount(ticket({ type: 'bug', labels: ['web', 'cli', 'docs'] }));
    const texts = [...root.querySelectorAll('.planning-row-labels .chip')].map((c) => c.textContent.trim());
    expect(texts).toEqual(['web', 'cli', 'docs']);
    expect(chipTexts()).toEqual(['web', 'cli', 'docs']);
  });

  it.each([[['web']], [['web', 'cli']]])('draws every label of %j and no count', async (labels) => {
    await mount(ticket({ type: 'bug', labels }));
    expect(chipTexts()).toEqual(labels);
    expect(chipTexts().some((t) => t.startsWith('+'))).toBe(false);
  });

  it('draws the first three labels and +1 for four', async () => {
    await mount(ticket({ type: 'bug', labels: ['web', 'cli', 'docs', 'mcp'] }));
    expect(chipTexts()).toEqual(['web', 'cli', 'docs', '+1']);
    expect(root.querySelector('.planning-row-labels').lastElementChild.getAttribute('title')).toBe('label mcp');
  });

  it('draws the first three labels and +2 for five', async () => {
    await mount(ticket({ type: 'bug', labels: ['web', 'cli', 'docs', 'mcp', 'server'] }));
    expect(chipTexts()).toEqual(['web', 'cli', 'docs', '+2']);
    expect(root.querySelector('.planning-row-labels').lastElementChild.getAttribute('title')).toBe(
      'labels mcp and server',
    );
  });

  it('follows a label change on a mounted row', async () => {
    const live = reactive(ticket({ type: 'bug', labels: ['web', 'cli', 'docs'] }));
    await mount(live);
    live.labels.push('mcp');
    await nextTick();
    expect(chipTexts()).toEqual(['web', 'cli', 'docs', '+1']);
    expect(root.querySelector('.planning-row-labels').lastElementChild.getAttribute('title')).toBe('label mcp');
    live.labels = ['web', 'cli'];
    await nextTick();
    expect(chipTexts()).toEqual(['web', 'cli']);
  });

  it('gives the title its whole text as a tooltip', async () => {
    await mount(ticket({ type: 'bug', title: 'A long title that the row cuts' }));
    expect(root.querySelector('.planning-row-title').getAttribute('title')).toBe('A long title that the row cuts');
  });
});
