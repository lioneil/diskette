<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import BoardToolbar from '../board/BoardToolbar.vue'
import KanbanColumn from './KanbanColumn.vue'
import { useBoard } from '../../composables/useBoard.js'
import { useBoardView } from '../../composables/useBoardView.js'
import { DEFAULT_FILTERS } from '../../lib/boardView.js'

const { error, load } = useBoard()
const { text, filters, viewColumns } = useBoardView()

const board = ref(null)
const collapsed = reactive(new Set())

const filtering = computed(
  () => text.value.trim() !== '' || Object.keys(DEFAULT_FILTERS).some((k) => filters[k].length),
)

function toggle(name) {
  if (collapsed.has(name)) collapsed.delete(name)
  else collapsed.add(name)
}

// A plain wheel over the board's empty space scrolls it sideways; inside a column it scrolls that
// column as usual, and Shift+wheel is left to the browser, which already scrolls sideways. Wheel
// ticks add to a target that the board eases toward each frame, so quick ticks glide instead of
// stepping, and a new tick mid-glide extends the target rather than restarting it.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
let wheelTarget = null
let frame = 0

function glide() {
  const el = board.value
  if (!el || wheelTarget === null) return
  const diff = wheelTarget - el.scrollLeft
  if (Math.abs(diff) <= 1) {
    el.scrollLeft = wheelTarget
    wheelTarget = null
    return
  }
  // at least a pixel a frame, since the browser rounds smaller steps away
  el.scrollLeft += Math.sign(diff) * Math.max(1, Math.abs(diff) * 0.2)
  frame = requestAnimationFrame(glide)
}

function onWheel(e) {
  const el = board.value
  if (e.shiftKey || e.ctrlKey || e.target.closest('.kcol')) return
  if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
  const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientWidth : 1
  e.preventDefault()
  if (reduceMotion.matches) {
    el.scrollLeft += e.deltaY * unit
    return
  }
  const start = wheelTarget === null
  const max = el.scrollWidth - el.clientWidth
  wheelTarget = Math.max(0, Math.min(max, (start ? el.scrollLeft : wheelTarget) + e.deltaY * unit))
  if (start) frame = requestAnimationFrame(glide)
}

// Arrow keys move between cards: up and down within a column, left and right to the neighbouring
// column that has cards, landing on the same row or the last card there.
function onKeydown(e) {
  const card = e.target.closest?.('.kcard')
  if (!card || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
  if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return
  e.preventDefault()
  const col = card.closest('.kcol')
  const cards = [...col.querySelectorAll('.kcard')]
  const idx = cards.indexOf(card)
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    cards[idx + (e.key === 'ArrowUp' ? -1 : 1)]?.focus()
    return
  }
  const cols = [...board.value.querySelectorAll('.kcol:not(.collapsed)')].filter((c) => c.querySelector('.kcard'))
  const target = cols[cols.indexOf(col) + (e.key === 'ArrowLeft' ? -1 : 1)]
  if (!target) return
  const next = target.querySelectorAll('.kcard')
  next[Math.min(idx, next.length - 1)].focus()
}

onMounted(() => {
  load()
  board.value.addEventListener('wheel', onWheel, { passive: false })
})
onBeforeUnmount(() => {
  board.value?.removeEventListener('wheel', onWheel)
  cancelAnimationFrame(frame)
})
</script>

<template>
  <BoardToolbar />
  <div v-if="error" class="callout error dk-banner" role="alert">
    <span class="callout-title">{{ error.message }}</span>
    <span v-if="error.hint" class="callout-body">{{ error.hint }}</span>
    <span class="callout-actions"><button class="btn outline xs" type="button" @click="load">Retry</button></span>
  </div>
  <div class="dk-board-wrap">
    <div ref="board" class="board" aria-label="Board" @keydown="onKeydown">
      <KanbanColumn
        v-for="c in viewColumns"
        :key="c.name"
        :column="c"
        :collapsed="collapsed.has(c.name)"
        :filtering="filtering"
        @toggle="toggle"
      />
    </div>
  </div>
</template>
