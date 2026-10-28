import { computed, ref } from 'vue'
import { getTickets } from '../api.js'
import { useMeta } from './useMeta.js'

const tickets = ref([])
const loading = ref(false)
const error = ref(null)

const { meta, loadMeta } = useMeta()
const columns = computed(() => meta.value?.columns ?? [])

async function load() {
  loading.value = true
  error.value = null
  try {
    const [, list] = await Promise.all([loadMeta(), getTickets()])
    tickets.value = list
  } catch (e) {
    error.value = e
  } finally {
    loading.value = false
  }
}

export function useBoard() {
  return { columns, tickets, loading, error, load }
}
