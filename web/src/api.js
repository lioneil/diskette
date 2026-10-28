// The server's API. Every call throws an Error carrying the API's message and hint.

async function fail(res) {
  const body = await res.json().catch(() => ({}))
  const info = body.error || {}
  const err = new Error(info.message || `HTTP ${res.status}`)
  err.hint = info.hint || ''
  err.code = info.code || ''
  err.status = res.status
  return err
}

async function request(url) {
  let res
  try {
    res = await fetch(url)
  } catch {
    const err = new Error('Cannot reach the server.')
    err.hint = 'Run diskette serve in the project folder.'
    throw err
  }
  if (!res.ok) throw await fail(res)
  return res
}

const json = async (url) => (await request(url)).json()

export const getMeta = () => json('/api/meta')

export function getTickets(q, all) {
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  if (all) params.set('all', '1')
  const qs = params.toString()
  return json(`/api/tickets${qs ? `?${qs}` : ''}`)
}

export const getTicket = (code) => json(`/api/tickets/${encodeURIComponent(code)}`)
export const getSprints = () => json('/api/sprints')

// A project file as text. The path is relative to the project folder.
export async function getFile(path) {
  const url = '/files/' + path.split('/').map(encodeURIComponent).join('/')
  return (await request(url)).text()
}

// Opens the live event stream. EventSource reconnects on its own after an error.
export function openEvents(onEvent, onOpen, onError) {
  const es = new EventSource('/api/events')
  es.onopen = () => onOpen?.()
  es.onerror = (e) => onError?.(e)
  es.onmessage = (e) => {
    try {
      onEvent(JSON.parse(e.data))
    } catch {
      // a frame that is not JSON carries nothing to act on
    }
  }
  return es
}
