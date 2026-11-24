// @vitest-environment happy-dom
import { createApp, h, nextTick, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import KanbanBoard from '@/components/board/KanbanBoard.vue';

const state = vi.hoisted(() => ({ error: null, isMissing: null, focusBoard: null }));

// The banner is a stub that offers a button emitting off, so the board's binding to it is what the tests watch.
vi.mock('@/components/board/BoardSprintBanner.vue', async () => {
  const { h } = await import('vue');
  return {
    default: {
      emits: ['off'],
      setup:
        (_, { emit }) =>
        () =>
          h('button', { id: 'sprint-banner', onClick: () => emit('off') }),
    },
  };
});
// Both banners are children of the transition, which would keep only the first, so it passes its slot through.
vi.mock('@/components/animations/FadeTransition.vue', () => ({
  default: {
    render() {
      return this.$slots.default();
    },
  },
}));
vi.mock('@/components/board/BoardToolbar.vue', () => ({ default: { render: () => null } }));
vi.mock('@/components/board/KanbanColumn.vue', () => ({ default: { render: () => null } }));
vi.mock('@/components/ticket/ItemDetail.vue', () => ({ default: { render: () => null } }));
vi.mock('@/components/ticket/TicketContextMenu.vue', () => ({ default: { render: () => null } }));
vi.mock('@/composables/useBoardLoad.js', () => ({ useBoardLoad: () => ({ error: state.error, load: vi.fn() }) }));
vi.mock('@/composables/useBoardView.js', () => ({
  useBoardView: () => ({ viewColumns: ref([]), collapsed: new Set(), toggleColumn: vi.fn() }),
}));
vi.mock('@/composables/useBoardFilters.js', () => ({ useBoardFilters: () => ({ filtering: ref(false) }) }));
vi.mock('@/composables/useBoardScroll.js', () => ({
  useBoardScroll: () => ({ onKeydown: vi.fn(), focusBoard: state.focusBoard }),
}));
vi.mock('@/composables/useBoardSprint.js', () => ({ useBoardSprint: () => ({ isMissing: state.isMissing }) }));
vi.mock('@/composables/useCardMoveKeys.js', () => ({ useCardMoveKeys: () => ({ onMoveKey: vi.fn() }) }));
vi.mock('@/composables/useTicketRoute.js', () => ({ useTicketRoute: () => ({ code: ref(''), close: vi.fn() }) }));

let app;
let root;

// Mounts the board.
async function mount() {
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(KanbanBoard) });
  app.mount(root);
  await nextTick();
}

const sprintBanner = () => root.querySelector('#sprint-banner');

beforeEach(() => {
  document.body.innerHTML = '<div id="overlays"></div>';
  state.error = ref(null);
  state.isMissing = ref(false);
  state.focusBoard = vi.fn();
});

afterEach(() => {
  app?.unmount();
  root?.remove();
});

describe('KanbanBoard banners', () => {
  it('shows the sprint banner while no sprint is active', async () => {
    state.isMissing.value = true;
    await mount();
    expect(sprintBanner()).not.toBeNull();
  });

  it('shows no sprint banner while a sprint is active', async () => {
    await mount();
    expect(sprintBanner()).toBeNull();
  });

  it('shows the error banner and not the sprint banner when both apply', async () => {
    state.isMissing.value = true;
    state.error.value = { message: 'Could not load the board', hint: 'Try again', offline: false };
    await mount();
    expect(root.textContent).toContain('Could not load the board');
    expect(sprintBanner()).toBeNull();
  });

  it('focuses the board when the sprint banner turns sprints off', async () => {
    state.isMissing.value = true;
    await mount();
    sprintBanner().click();
    expect(state.focusBoard).toHaveBeenCalledTimes(1);
  });
});
