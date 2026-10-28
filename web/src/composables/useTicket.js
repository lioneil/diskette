import { ref } from 'vue'
import { getTicket } from '../api.js'

// One ticket in full. A load that finishes after a newer one began is dropped, so following a link
// quickly never shows the earlier ticket.
export function useTicket() {
  const ticket = ref(null)
  const notFound = ref(false)
  const loading = ref(false)
  const error = ref(null)
  let turn = 0

  async function load(code) {
    const mine = ++turn
    loading.value = true
    notFound.value = false
    error.value = null
    try {
      const t = await getTicket(code)
      if (mine !== turn) return
      ticket.value = t
    } catch (e) {
      if (mine !== turn) return
      // A refetch of the ticket on screen that fails for any reason but 404 keeps what is shown.
      if (e.status !== 404 && ticket.value?.code === code) return
      ticket.value = null
      if (e.status === 404) notFound.value = true
      else error.value = e
    } finally {
      if (mine === turn) loading.value = false
    }
  }

  return { ticket, notFound, loading, error, load }
}
