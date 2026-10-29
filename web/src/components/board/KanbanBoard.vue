<script setup>
import { useTemplateRef } from 'vue'
import FadeTransition from '@/components/animations/FadeTransition.vue'
import BoardToolbar from '@/components/board/BoardToolbar.vue'
import Button from '@/components/controls/Button.vue'
import KanbanColumn from './KanbanColumn.vue'
import ItemDetail from '@/components/ticket/ItemDetail.vue'
import { useBoardFilters } from '@/composables/useBoardFilters.js'
import { useBoardLoad } from '@/composables/useBoardLoad.js'
import { useBoardScroll } from '@/composables/useBoardScroll.js'
import { useBoardView } from '@/composables/useBoardView.js'
import { useCloseTicket } from '@/composables/useCloseTicket.js'

const { error, load } = useBoardLoad()
const { viewColumns, collapsed, toggleColumn } = useBoardView()
const { filtering } = useBoardFilters()
const { code, close } = useCloseTicket()

const board = useTemplateRef('board')
const { onKeydown } = useBoardScroll(board)
</script>

<template>
  <BoardToolbar />
  <FadeTransition>
    <div v-if="error" class="callout error dk-banner" role="alert">
      <span class="callout-title">{{ error.message }}</span>
      <span v-if="error.hint" class="callout-body">{{ error.hint }}</span>
      <span class="callout-actions"><Button variant="outline" size="xs" @click="load">Retry</Button></span>
    </div>
  </FadeTransition>
  <div class="dk-board-wrap">
    <div ref="board" class="board" aria-label="Board" @keydown="onKeydown">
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
