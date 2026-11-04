import { ref } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const fake = vi.hoisted(() => ({ canWrite: null, ask: null, close: null, copyPath: null, copyTicketLink: null }));
vi.mock('@/composables/useMeta.js', () => ({ useMeta: () => ({ canWrite: fake.canWrite }) }));
vi.mock('@/composables/useConfirmDialog.js', () => ({ useConfirmDialog: () => ({ ask: (o) => fake.ask(o) }) }));
vi.mock('@/composables/useTicketRoute.js', () => ({ useTicketRoute: () => ({ close: () => fake.close() }) }));
vi.mock('@/composables/useClipboard.js', () => ({
  useClipboard: () => ({ copyPath: (p) => fake.copyPath(p), copyTicketLink: (c) => fake.copyTicketLink(c) }),
}));

import { useTicketActions } from '@/composables/useTicketActions.js';

const TICKET = {
  code: 'DEV-0033',
  path: 'docs/dev/done/DEV-0033/DEV-0033-ticket-show-the-active-sprint-on-the-web-board.md',
};
const writes = { archive: vi.fn(async () => true), remove: vi.fn(async () => true) };
const els = () => ({ menu: ref({ show: vi.fn() }), trigger: ref({ $el: { tagName: 'BUTTON' } }) });

describe('the more actions menu', () => {
  beforeEach(() => {
    fake.canWrite = ref(true);
    fake.ask = vi.fn(async () => true);
    fake.close = vi.fn();
    fake.copyPath = vi.fn();
    fake.copyTicketLink = vi.fn();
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
