import { computed, reactive, ref, watch } from 'vue'
import { useBoard } from './useBoard.js'
import {
  DEFAULT_FILTERS,
  DEFAULT_SORT,
  SORT_FIELDS,
  filterTickets,
  groupByColumn,
  sortTickets,
} from '../lib/boardView.js'

const STORAGE_KEY = 'diskette.board.view'

const text = ref('')
const filters = reactive(structuredClone(DEFAULT_FILTERS))
const sort = reactive({ ...DEFAULT_SORT })

// Restores the saved filters and sort. Storage that throws or holds something unreadable leaves the defaults.
function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (!saved || typeof saved !== 'object') return
    for (const key of Object.keys(DEFAULT_FILTERS)) {
      const list = saved.filters?.[key]
      if (Array.isArray(list) && list.every((v) => typeof v === 'string')) filters[key] = list
    }
    if (SORT_FIELDS.includes(saved.sort?.field)) {
      sort.field = saved.sort.field
      sort.dir = saved.sort.dir === 'desc' ? 'desc' : 'asc'
    }
  } catch {
    // unreadable storage leaves the defaults
  }
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ filters, sort }))
  } catch {
    // storage may be full or blocked; the view just is not remembered
  }
}

restore()
watch([filters, sort], save, { deep: true })

const { columns, tickets } = useBoard()

const viewColumns = computed(() =>
  groupByColumn(sortTickets(filterTickets(tickets.value, text.value, filters), sort), columns.value),
)

export function useBoardView() {
  return { text, filters, sort, viewColumns }
}
