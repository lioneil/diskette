import { nextTick, ref } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const fake = vi.hoisted(() => ({
  open: null,
  expand: null,
  canWrite: null,
  ask: null,
  close: null,
  copyPath: null,
  copyTicketLink: null,
  total: 0,
}));
vi.mock('@/composables/useEpicProgress.js', () => ({
  useEpicProgress: () => ({ progressOf: (code) => ({ total: code === 'DEV-0033' ? fake.total : 0 }) }),
}));
vi.mock('@/composables/useMeta.js', () => ({ useMeta: () => ({ canWrite: fake.canWrite }) }));
vi.mock('@/composables/useConfirmDialog.js', () => ({ useConfirmDialog: () => ({ ask: (o) => fake.ask(o) }) }));
vi.mock('@/composables/useTicketRoute.js', () => ({ useTicketRoute: () => ({ close: () => fake.close() }) }));
vi.mock('@/composables/useClipboard.js', () => ({
  useClipboard: () => ({ copyPath: (p) => fake.copyPath(p), copyTicketLink: (c) => fake.copyTicketLink(c) }),
}));

vi.mock('@/composables/useNewTicketModal.js', () => ({
  useNewTicketModal: () => ({ open: (...a) => fake.open(...a) }),
}));
vi.mock('@/composables/useDrawerCollapse.js', () => ({
  useDrawerCollapse: () => ({ expand: (...a) => fake.expand(...a) }),
}));

import { useTicketActions } from '@/composables/useTicketActions.js';

const TICKET = {
  code: 'DEV-0033',
  path: 'docs/dev/done/DEV-0033/DEV-0033-ticket-show-the-active-sprint-on-the-web-board.md',
};
const EPIC = { ...TICKET, type: 'epic' };
const writes = { archive: vi.fn(async () => true), remove: vi.fn(async () => true) };
const els = () => ({ menu: ref({ show: vi.fn() }), trigger: ref({ $el: { tagName: 'BUTTON' } }) });

describe('the more actions menu', () => {
  beforeEach(() => {
    fake.canWrite = ref(true);
    fake.ask = vi.fn(async () => true);
    fake.close = vi.fn();
    fake.copyPath = vi.fn();
    fake.copyTicketLink = vi.fn();
    fake.open = vi.fn();
    fake.expand = vi.fn();
    fake.total = 0;
  });

  it('offers the copy items, then archive and delete with write access', () => {
    const { items } = useTicketActions(TICKET, writes, els());
    expect(items.value.map((i) => i.key)).toEqual(['link', 'path', 'archive', 'delete']);
  });

  it('offers only the copy items without write access', () => {
    fake.canWrite.value = false;
    expect(useTicketActions(TICKET, writes, els()).items.value.map((i) => i.key)).toEqual(['link', 'path']);
    fake.canWrite.value = true;
    expect(useTicketActions(TICKET, null, els()).items.value.map((i) => i.key)).toEqual(['link', 'path']);
  });

  it('offers New ticket in this epic first for an epic with write access', () => {
    const { items } = useTicketActions(EPIC, writes, els());
    expect(items.value.map((i) => i.key)).toEqual(['newTicket', 'link', 'path', 'archive', 'delete']);
  });

  it('disables Delete permanently for an epic with tickets, with the reason', () => {
    fake.total = 3;
    const remove = useTicketActions(EPIC, writes, els()).items.value.find((i) => i.key === 'delete');
    expect(remove).toMatchObject({ disabled: true, hint: 'Move its tickets to another epic first' });
  });

  it('enables it for an epic with none and for any other type', () => {
    const find = (ticket) => useTicketActions(ticket, writes, els()).items.value.find((i) => i.key === 'delete');
    expect(find(EPIC).disabled).toBeFalsy();
    fake.total = 3;
    expect(find({ ...TICKET, type: 'feature' }).disabled).toBeFalsy();
  });

  it('leaves it out for another type, for a viewer and without a write store', () => {
    const feature = { ...TICKET, type: 'feature' };
    expect(useTicketActions(feature, writes, els()).items.value.map((i) => i.key)).not.toContain('newTicket');
    expect(useTicketActions(EPIC, null, els()).items.value.map((i) => i.key)).not.toContain('newTicket');
    fake.canWrite.value = false;
    expect(useTicketActions(EPIC, writes, els()).items.value.map((i) => i.key)).not.toContain('newTicket');
  });

  it('opens the modal with the epic fixed once the menu has closed', async () => {
    const pending = useTicketActions(EPIC, writes, els()).run('newTicket');
    expect(fake.open).not.toHaveBeenCalled();
    await pending;
    await nextTick();
    expect(fake.open).toHaveBeenCalledWith('', { parent: 'DEV-0033' });
  });

  it('expands the Tickets section before it opens the modal', async () => {
    await useTicketActions(EPIC, writes, els()).run('newTicket');
    expect(fake.expand).toHaveBeenCalledWith('tickets');
    expect(fake.expand.mock.invocationCallOrder[0]).toBeLessThan(fake.open.mock.invocationCallOrder[0]);
  });

  it('copies the link and the file path', () => {
    const { run } = useTicketActions(TICKET, writes, els());
    run('link');
    run('path');
    expect(fake.copyTicketLink).toHaveBeenCalledWith('DEV-0033');
    expect(fake.copyPath).toHaveBeenCalledWith(TICKET.path);
  });

  it('archives after asking, and closes the drawer', async () => {
    await useTicketActions(TICKET, writes, els()).run('archive');
    expect(fake.ask).toHaveBeenCalled();
    expect(writes.archive).toHaveBeenCalledWith('DEV-0033');
    expect(fake.close).toHaveBeenCalled();
  });

  it('opens the menu under its button', () => {
    const parts = els();
    useTicketActions(TICKET, writes, parts).open();
    expect(parts.menu.value.show).toHaveBeenCalledWith(parts.trigger.value.$el);
  });
});
