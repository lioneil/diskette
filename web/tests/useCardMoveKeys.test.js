// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useCardMoveKeys } from '@/composables/useCardMoveKeys.js';
import { useMeta } from '@/composables/useMeta.js';

const writes = { move: vi.fn() };
vi.mock('@/composables/useTicketWrites.js', () => ({ useTicketWrites: () => writes }));

// Mounts the keys in an app and returns the keydown handler.
const mountKeys = () => {
  let onMoveKey;
  createApp({
    setup() {
      ({ onMoveKey } = useCardMoveKeys());
      return () => h('div');
    },
  }).mount(document.createElement('div'));
  return onMoveKey;
};

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('moving a card with the keyboard', () => {
  afterEach(() => {
    useBoardView().sort.field = 'manual';
  });

  it('says Switch to Board order to reorder while sprints are off', async () => {
    useMeta().meta.value = { dir: '/work/a', can_write: true, columns: [{ name: 'todo' }], sprints: false };
    useBoardView().sort.field = 'priority';
    const onMoveKey = mountKeys();
    const body = document.createElement('div');
    body.dataset.column = 'todo';
    const card = document.createElement('div');
    card.dataset.card = 'A';
    card.dataset.code = 'A';
    body.append(card);
    document.body.append(body);
    await onMoveKey({ target: card, key: 'ArrowDown', preventDefault() {} });
    await settle();
    expect(useAnnounce().message.value).toBe('Switch to Board order to reorder');
  });

  it('says Switch to Planning order to reorder', async () => {
    useMeta().meta.value = { dir: '/work/a', can_write: true, columns: [{ name: 'todo' }] };
    useBoardView().sort.field = 'priority';
    const onMoveKey = mountKeys();
    const body = document.createElement('div');
    body.dataset.column = 'todo';
    const card = document.createElement('div');
    card.dataset.card = 'A';
    card.dataset.code = 'A';
    body.append(card);
    document.body.append(body);
    await onMoveKey({ target: card, key: 'ArrowDown', preventDefault() {} });
    await settle();
    expect(useAnnounce().message.value).toBe('Switch to Planning order to reorder');
    expect(writes.move).not.toHaveBeenCalled();
  });

  describe('of an epic that follows its tickets', () => {
    // Mounts the keys on a board with an epic E and its ticket in todo, and returns the handler and the epic's card.
    const setup = () => {
      useMeta().meta.value = {
        dir: '/work/a',
        can_write: true,
        columns: [{ name: 'todo' }, { name: 'done', resolved: true }],
      };
      useBoard().tickets.value = [
        { code: 'E', column: 'todo', type: 'epic' },
        { code: 'T', column: 'todo', type: 'task', parent: 'E' },
      ];
      useBoardView().sort.field = 'manual';
      const onMoveKey = mountKeys();
      const body = document.createElement('div');
      body.dataset.column = 'todo';
      let epic;
      for (const code of ['E', 'T']) {
        const el = document.createElement('div');
        el.dataset.card = code;
        el.dataset.code = code;
        body.append(el);
        epic ??= el;
      }
      document.body.append(body);
      return { onMoveKey, epic };
    };

    it('says why it stays when moved to another lane', async () => {
      writes.move.mockClear();
      const { onMoveKey, epic } = setup();
      await onMoveKey({ target: epic, key: 'ArrowRight', preventDefault() {} });
      await settle();
      expect(useAnnounce().message.value).toBe('E follows its tickets');
      expect(writes.move).not.toHaveBeenCalled();
    });

    it('still moves within its lane', async () => {
      writes.move.mockClear();
      const { onMoveKey, epic } = setup();
      await onMoveKey({ target: epic, key: 'ArrowDown', preventDefault() {} });
      await settle();
      expect(writes.move).toHaveBeenCalled();
    });
  });
});
