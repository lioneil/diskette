import { ref } from 'vue'
import { getMeta } from '../api.js'

// One copy for the whole app: the board, the palette and the live updates share it.
const meta = ref(null)

async function loadMeta() {
  meta.value = await getMeta()
  return meta.value
}

export function useMeta() {
  return { meta, loadMeta }
}
