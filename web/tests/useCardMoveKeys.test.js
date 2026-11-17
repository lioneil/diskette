// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useCardMoveKeys } from '@/composables/useCardMoveKeys.js';
import { useMeta } from '@/composables/useMeta.js';

const writes = { move: vi.fn() };
vi.mock('@/composables/useTicketWrites.js', () => ({ useTicketWrites: () => writes }));

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('moving a card with the keyboard', () => {
  afterEach(() => {
    useBoardView().sort.field = 'manual';
  });

  it('says Switch to Planning order to reorder', async () => {
    useMeta().meta.value = { dir: '/work/a', can_write: true, columns: [{ name: 'todo' }] };
    useBoardView().sort.field = 'priority';
    let onMoveKey;
    createApp({
      setup() {
        ({ onMoveKey } = useCardMoveKeys());
        return () => h('div');
      },
    }).mount(document.createElement('div'));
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
});
