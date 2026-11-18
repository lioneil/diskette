// @vitest-environment happy-dom
import { nextTick, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ask = vi.hoisted(() => vi.fn(async () => true));
vi.mock('@/composables/useConfirmDialog.js', () => ({ useConfirmDialog: () => ({ ask }) }));
const api = vi.hoisted(() => ({ archiveTicket: vi.fn(async () => ({})), deleteTicket: vi.fn(async () => ({})) }));
vi.mock('@/api/tickets.js', () => api);
const copyTicketLink = vi.hoisted(() => vi.fn());
vi.mock('@/composables/useClipboard.js', () => ({ useClipboard: () => ({ copyTicketLink }) }));
const openNewTicket = vi.hoisted(() => vi.fn());
vi.mock('@/composables/useNewTicketModal.js', () => ({ useNewTicketModal: () => ({ open: openNewTicket }) }));
const closeSheet = vi.hoisted(() => vi.fn(async () => {}));
vi.mock('@/composables/usePlanningEpicsSheetState.js', () => ({
  usePlanningEpicsSheetState: () => ({ closeSheet }),
}));

const columns = [{ name: 'todo' }, { name: 'done', resolved: true }];
const ticket = (code, extra = {}) => ({
  code,
  title: code,
  column: 'todo',
  type: 'task',
  priority: 'Medium',
  ...extra,
});

let filters;
let onOpen;
let host;

async function load({ canWrite = true, sheet = false } = {}) {
  vi.resetModules();
  localStorage.clear();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  useMeta().meta.value = { dir: '/w', columns, can_write: canWrite };
  useBoard().tickets.value = [
    ticket('DEV-0090', { type: 'epic' }),
    ticket('DEV-0094', { type: 'epic' }),
    ticket('DEV-0092', { type: 'epic' }),
    ticket('DEV-0095', { type: 'epic' }),
    ticket('DEV-0001', { parent: 'DEV-0094' }),
    ticket('DEV-0002', { parent: 'DEV-0094' }),
    ticket('DEV-0003', { parent: 'DEV-0094' }),
  ];
  const { usePlanningView } = await import('@/composables/usePlanningView.js');
  filters = usePlanningView().filters;
  filters.type = ['bug'];
  filters.epic = ['DEV-0090'];
  onOpen = vi.fn();
  const { usePlanningEpicMenu } = await import('@/composables/usePlanningEpicMenu.js');
  return usePlanningEpicMenu({ menu: ref(null), root: () => host, sheet: () => sheet, onOpen });
}

const keys = (items) => items.map((it) => it.key ?? 'separator');
const settle = async () => {
  await nextTick();
  await nextTick();
  await Promise.resolve();
};

/** Builds a card with the given epics in one list, and a New epic button. */
const buildCard = (codes) => {
  host = document.createElement('div');
  host.innerHTML = `<ul data-epic-list>${codes.map((c) => `<li><button data-epic="${c}">${c}</button></li>`).join('')}</ul><button data-epics-new>New</button>`;
  document.body.append(host);
};
const focused = () =>
  document.activeElement?.getAttribute('data-epic') ?? document.activeElement?.hasAttribute('data-epics-new');

beforeEach(() => {
  vi.clearAllMocks();
  ask.mockResolvedValue(true);
});

afterEach(() => {
  host?.remove();
  host = undefined;
});

describe('the epic menu items', () => {
  it('gives a writer every item in order', async () => {
    const { items } = await load();
    expect(keys(items('DEV-0094'))).toEqual([
      'open',
      'only',
      'new-ticket',
      'separator',
      'copy-link',
      'separator',
      'archive',
      'delete',
    ]);
  });

  it('gives a reader Open, Show only its tickets and Copy link', async () => {
    const { items } = await load({ canWrite: false });
    expect(keys(items('DEV-0094'))).toEqual(['open', 'only', 'separator', 'copy-link']);
  });

  it('labels each item with its icon, and marks Delete permanently as danger', async () => {
    const { items } = await load();
    const list = items('DEV-0095').filter((it) => it.key);
    expect(list.map((it) => it.label)).toEqual([
      'Open',
      'Show only its tickets',
      'New ticket in this epic',
      'Copy link',
      'Archive',
      'Delete permanently',
    ]);
    // The composable is freshly loaded, so its icons come from the same module registry as these imports.
    const icon = async (name) => (await import(`@/components/icons/${name}.vue`)).default;
    const icons = await Promise.all(
      ['IconExternalLink', 'IconFunnel', 'IconPlus', 'IconLink', 'IconArchive', 'IconTrash2'].map(icon),
    );
    expect(list.map((it) => it.icon)).toEqual(icons);
    expect(list.at(-1).danger).toBe(true);
  });

  it('disables Delete permanently for an epic with tickets, with the reason', async () => {
    const { items } = await load();
    const withTickets = items('DEV-0094').at(-1);
    expect(withTickets).toMatchObject({
      key: 'delete',
      disabled: true,
      hint: 'Move its tickets to another epic first',
    });
    const empty = items('DEV-0095').at(-1);
    expect(empty.disabled).toBeUndefined();
    expect(empty.hint).toBeUndefined();
  });
});

describe('what a pick does', () => {
  const pickFor = async (key, code = 'DEV-0094', options) => {
    const menu = await load(options);
    menu.current.value = code;
    menu.pick(key);
    await settle();
    return menu;
  };

  it("opens the epic through the card's handler", async () => {
    await pickFor('open');
    expect(onOpen).toHaveBeenCalledWith('DEV-0094');
  });

  it("shows only the epic's tickets and keeps the other filters", async () => {
    await pickFor('only');
    expect(filters.epic).toEqual(['DEV-0094']);
    expect(filters.type).toEqual(['bug']);
  });

  it('opens New ticket with the epic fixed', async () => {
    await pickFor('new-ticket');
    expect(openNewTicket).toHaveBeenCalledWith('', { parent: 'DEV-0094' });
  });

  it('copies the link', async () => {
    await pickFor('copy-link');
    expect(copyTicketLink).toHaveBeenCalledWith('DEV-0094');
  });

  it('deletes after asking, with the typed code', async () => {
    await pickFor('delete', 'DEV-0095');
    expect(ask).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Delete DEV-0095 permanently?', typed: 'DEV-0095' }),
    );
    expect(api.deleteTicket).toHaveBeenCalledWith('DEV-0095');
  });
});

describe('focus after an archive', () => {
  const archive = async (code, codes) => {
    buildCard(codes);
    const menu = await load();
    api.archiveTicket.mockImplementationOnce(async () => {
      host.querySelector(`[data-epic="${code}"]`).remove();
      return {};
    });
    menu.current.value = code;
    menu.pick('archive');
    await vi.waitFor(() => expect(api.archiveTicket).toHaveBeenCalledWith(code));
    await settle();
  };

  it('asks, archives, then focuses the next epic', async () => {
    await archive('DEV-0094', ['DEV-0090', 'DEV-0094', 'DEV-0092']);
    expect(ask).toHaveBeenCalledWith(expect.objectContaining({ title: 'Archive DEV-0094?', action: 'Archive' }));
    expect(focused()).toBe('DEV-0092');
  });

  it('focuses the previous epic after the last one goes', async () => {
    await archive('DEV-0092', ['DEV-0090', 'DEV-0094', 'DEV-0092']);
    expect(focused()).toBe('DEV-0094');
  });

  it('focuses New epic after the only one goes', async () => {
    await archive('DEV-0094', ['DEV-0094']);
    expect(focused()).toBe(true);
  });

  it('leaves focus alone when the archive is cancelled', async () => {
    buildCard(['DEV-0090', 'DEV-0094', 'DEV-0092']);
    const menu = await load();
    ask.mockResolvedValueOnce(false);
    menu.current.value = 'DEV-0094';
    menu.pick('archive');
    await settle();
    expect(api.archiveTicket).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(document.body);
  });

  it('leaves focus alone when the archive is refused', async () => {
    buildCard(['DEV-0090', 'DEV-0094', 'DEV-0092']);
    const menu = await load();
    api.archiveTicket.mockRejectedValueOnce(new Error('no'));
    menu.current.value = 'DEV-0094';
    menu.pick('archive');
    await vi.waitFor(() => expect(api.archiveTicket).toHaveBeenCalled());
    await settle();
    expect(document.activeElement).toBe(document.body);
  });
});

describe('in the Epics sheet', () => {
  it.each(['only', 'new-ticket', 'archive', 'delete'])('closes the sheet first for %s', async (key) => {
    const menu = await load({ sheet: true });
    const order = [];
    closeSheet.mockReset();
    openNewTicket.mockReset();
    let epicAtClose;
    closeSheet.mockImplementation(async () => {
      order.push('close');
      epicAtClose = [...filters.epic];
    });
    openNewTicket.mockImplementation(() => order.push('action'));
    ask.mockReset();
    ask.mockImplementation(async () => {
      order.push('action');
      return false;
    });
    menu.current.value = 'DEV-0095';
    menu.pick(key);
    await settle();
    expect(closeSheet).toHaveBeenCalledWith({ restoreFocus: true });
    if (key === 'only') {
      expect(epicAtClose).toEqual(['DEV-0090']);
      await vi.waitFor(() => expect([...filters.epic]).toEqual(['DEV-0095']));
    } else await vi.waitFor(() => expect(order).toEqual(['close', 'action']));
  });

  it('leaves the sheet open for Copy link and Open', async () => {
    const menu = await load({ sheet: true });
    menu.current.value = 'DEV-0094';
    menu.pick('copy-link');
    menu.pick('open');
    await settle();
    expect(closeSheet).not.toHaveBeenCalled();
  });
});
