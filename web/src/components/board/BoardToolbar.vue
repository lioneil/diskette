<script setup>
import { computed } from 'vue'
import Icon from '../icons/Icon.vue'
import SearchInput from './SearchInput.vue'
import FilterPopover from './FilterPopover.vue'
import SortControl from './SortControl.vue'
import { useBoard } from '../../composables/useBoard.js'
import { useBoardView } from '../../composables/useBoardView.js'
import { DEFAULT_FILTERS, NONE, PRIORITY_RANK } from '../../lib/boardView.js'

const { tickets } = useBoard()
const { text, filters, viewColumns } = useBoardView()

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)

// The values a menu offers: those on the board now, plus any chosen earlier that no ticket has any more.
function values(key, pick) {
  const set = new Set()
  for (const t of tickets.value) for (const v of pick(t)) if (v) set.add(v)
  for (const v of filters[key]) if (v !== NONE) set.add(v)
  return [...set]
}

const byName = (a, b) => a.localeCompare(b)
const menus = computed(() => [
  {
    key: 'type',
    label: 'Type',
    options: values('type', (t) => [t.type]).sort(byName).map((v) => ({ value: v, label: cap(v) })),
  },
  {
    key: 'priority',
    label: 'Priority',
    options: values('priority', (t) => [t.priority])
      .sort((a, b) => (PRIORITY_RANK[a] ?? 99) - (PRIORITY_RANK[b] ?? 99))
      .map((v) => ({ value: v, label: v })),
  },
  {
    key: 'assignee',
    label: 'Assignee',
    options: [
      ...values('assignee', (t) => [t.assignee]).sort(byName).map((v) => ({ value: v, label: v, handle: v })),
      { value: NONE, label: 'Unassigned', nobody: true },
    ],
  },
  {
    key: 'label',
    label: 'Label',
    options: values('label', (t) => t.labels ?? []).sort(byName).map((v) => ({ value: v, label: v })),
  },
  {
    key: 'sprint',
    label: 'Sprint',
    options: [
      ...values('sprint', (t) => [t.sprint]).sort(byName).map((v) => ({ value: v, label: v })),
      { value: NONE, label: 'No sprint' },
    ],
  },
])

const anyMenuFilter = computed(() => Object.keys(DEFAULT_FILTERS).some((k) => filters[k].length))
const filtering = computed(() => anyMenuFilter.value || text.value.trim() !== '')

const total = computed(() => {
  const names = new Set(viewColumns.value.map((c) => c.name))
  return tickets.value.filter((t) => names.has(t.column)).length
})
const shown = computed(() => viewColumns.value.reduce((n, c) => n + c.tickets.length, 0))
const count = computed(() => (filtering.value ? `${shown.value} of ${total.value} tickets` : `${total.value} tickets`))

function clear() {
  for (const k of Object.keys(DEFAULT_FILTERS)) filters[k] = []
}
</script>

<template>
  <header class="dk-head">
    <h1>Board</h1>
    <span class="dk-head-count" aria-live="polite">{{ count }}</span>
    <div class="dk-tools" role="toolbar" aria-label="Filter and sort">
      <SearchInput v-model="text" />
      <div class="dk-filterbar">
        <div class="dk-filters">
          <FilterPopover v-for="m in menus" :key="m.key" v-model="filters[m.key]" :label="m.label" :options="m.options" />
          <button v-if="anyMenuFilter" class="btn ghost sm" type="button" @click="clear">
            <Icon class="s16" name="x" /> Clear
          </button>
        </div>
        <span class="vsep" aria-hidden="true"></span>
        <SortControl />
      </div>
    </div>
  </header>
</template>
