<script setup>
import { useTemplateRef } from 'vue';
import FadeTransition from '@/components/animations/FadeTransition.vue';
import BoardSelectionBar from '@/components/board/BoardSelectionBar.vue';
import BoardToolbar from '@/components/board/BoardToolbar.vue';
import Banner from '@/components/feedback/Banner.vue';
import Button from '@/components/controls/Button.vue';
import Flex from '@/components/containers/Flex.vue';
import KanbanColumn from './KanbanColumn.vue';
import ItemDetail from '@/components/ticket/ItemDetail.vue';
import TicketContextMenu from '@/components/ticket/TicketContextMenu.vue';
import Scrim from '@/components/containers/Scrim.vue';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useBoardFilters } from '@/composables/useBoardFilters.js';
import { useBatch } from '@/composables/useBatch.js';
import { useBoardDrag } from '@/composables/useBoardDrag.js';
import { useBoardLoad } from '@/composables/useBoardLoad.js';
import { useBoardScroll } from '@/composables/useBoardScroll.js';
import { useBoardSelection } from '@/composables/useBoardSelection.js';
import { useBoardSelectionKeys } from '@/composables/useBoardSelectionKeys.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useCardMoveKeys } from '@/composables/useCardMoveKeys.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

const { error, load } = useBoardLoad();
const { viewColumns, collapsed, toggleColumn } = useBoardView();
const { filtering } = useBoardFilters();
const { code, close } = useTicketRoute();

const board = useComponentElement(useTemplateRef('board'));
const { onKeydown } = useBoardScroll(board);
const { onMoveKey } = useCardMoveKeys();
const { onKeydown: onSelectKey } = useBoardSelectionKeys();
const { count } = useBoardSelection({ clearOnLeave: true });
const { isBusy } = useBatch();
const { isDragging } = useBoardDrag();
</script>

<template>
  <BoardToolbar />
  <FadeTransition>
    <Banner v-if="error && !error.offline" :body="error.hint" :title="error.message" color="error">
      <template #actions><Button color="error" size="x-small" @click="load">Retry</Button></template>
    </Banner>
  </FadeTransition>
  <Flex class="kanban-board-wrap" gap="none">
    <Flex
      ref="board"
      :class="[
        'kanban-board-columns',
        { 'kanban-board-columns-selecting': count > 0 || isBusy, 'kanban-board-columns-dragging': isDragging },
      ]"
      align="start"
      aria-label="Board"
      gap="default"
      @keydown="onSelectKey"
      @keydown.alt="onMoveKey"
      @keydown.exact="onKeydown"
    >
      <KanbanColumn
        v-for="c in viewColumns"
        :key="c.name"
        :collapsed="collapsed.has(c.name)"
        :column="c"
        :filtering="filtering"
        @toggle="toggleColumn"
      />
    </Flex>
  </Flex>
  <TicketContextMenu />
  <BoardSelectionBar />
  <Teleport defer to="#overlays">
    <Scrim v-if="code" clear @close="close" />
    <FadeTransition>
      <ItemDetail v-if="code" :code="code" @close="close" />
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
/* The board runs edge to edge so columns scroll under its sides; the side gutter is margin on the
   first and last columns. It pads its top and bottom, so a column's max-height of 100% is measured
   inside that space and never spills into a vertical scrollbar. */
.kanban-board-wrap {
  flex: 1;
  min-height: 0;
}
.kanban-board-columns {
  flex: 1;
  min-width: 0;
  min-height: 0;
  height: 100%;
  padding: 14px 0;
  overflow-x: auto;
  overflow-y: hidden;
}

@media (max-width: 760px) {
  .kanban-board-columns {
    padding: 12px 0;
    scroll-snap-type: x mandatory;
  }
}

/* A card held near a side edge scrolls the board in small steps, which snapping would pull back */
.kanban-board-columns.kanban-board-columns-dragging {
  scroll-snap-type: none;
}

/* While cards are selected or a batch runs the selection bar floats over the board's foot, so the lanes end above it:
   the bar's offset (20 px), its height (about 50 px) and a margin */
.kanban-board-columns.kanban-board-columns-selecting {
  padding-bottom: calc(var(--space-16) + var(--space-5) + env(safe-area-inset-bottom));
}
</style>
