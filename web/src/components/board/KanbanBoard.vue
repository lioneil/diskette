<script setup>
import { useTemplateRef } from 'vue';
import FadeTransition from '@/components/animations/FadeTransition.vue';
import BoardToolbar from '@/components/board/BoardToolbar.vue';
import Button from '@/components/controls/Button.vue';
import KanbanColumn from './KanbanColumn.vue';
import ItemDetail from '@/components/ticket/ItemDetail.vue';
import { useBoardFilters } from '@/composables/useBoardFilters.js';
import { useBoardLoad } from '@/composables/useBoardLoad.js';
import { useBoardScroll } from '@/composables/useBoardScroll.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useCardMoves } from '@/composables/useCardMoves.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

const { error, load } = useBoardLoad();
const { viewColumns, collapsed, toggleColumn } = useBoardView();
const { filtering } = useBoardFilters();
const { code, close } = useTicketRoute();

const board = useTemplateRef('board');
const { onKeydown } = useBoardScroll(board);
const { onMoveKey } = useCardMoves();
</script>

<template>
  <BoardToolbar />
  <FadeTransition>
    <div v-if="error && !error.offline" class="callout error dk-banner" role="alert">
      <span class="callout-title">{{ error.message }}</span>
      <span v-if="error.hint" class="callout-body">{{ error.hint }}</span>
      <span class="callout-actions"><Button variant="outline" size="xs" @click="load">Retry</Button></span>
    </div>
  </FadeTransition>
  <div class="dk-board-wrap">
    <div ref="board" class="board" aria-label="Board" @keydown.exact="onKeydown" @keydown.alt="onMoveKey">
      <KanbanColumn
        v-for="c in viewColumns"
        :key="c.name"
        :column="c"
        :collapsed="collapsed.has(c.name)"
        :filtering="filtering"
        @toggle="toggleColumn"
      />
    </div>
  </div>
  <Teleport to="#dk-overlays" defer>
    <FadeTransition>
      <div v-if="code" class="dk-drawer-scrim" aria-hidden="true" @click="close"></div>
    </FadeTransition>
    <FadeTransition>
      <ItemDetail v-if="code" :code="code" @close="close" />
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
/* The board runs edge to edge so columns scroll under its sides; the side gutter is margin on the
   first and last columns. It pads its top and bottom, so a column's max-height of 100% is measured
   inside that space and never spills into a vertical scrollbar. */
.dk-board-wrap {
  flex: 1;
  min-height: 0;
  display: flex;
}
.dk-board-wrap .board {
  --dk-gy: 14px;
  height: 100%;
  min-width: 0;
  padding: var(--dk-gy) 0;
  overflow-y: hidden;
}

/* The ticket panel slides over the board, above a scrim; clicking the scrim closes it */
.dk-drawer-scrim {
  position: absolute;
  inset: 0;
  z-index: 2;
  background: var(--scrim);
  animation: fade var(--dur) var(--ease);
}
.dk-drawer-scrim.dk-leaving {
  animation: dk-fade-out 140ms var(--ease) forwards;
}

@media (max-width: 760px) {
  .dk-board-wrap .board {
    --dk-gy: 12px;
    scroll-snap-type: x mandatory;
  }
  .dk-drawer-scrim {
    position: fixed;
    z-index: calc(var(--z-sheet) - 1);
  }
}
</style>
