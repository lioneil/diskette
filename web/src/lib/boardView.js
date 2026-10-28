// Pure filter, sort and grouping for the board. No Vue, no DOM; never mutates its inputs.

export const PRIORITY_RANK = { Highest: 0, High: 1, Medium: 2, Low: 3, Lowest: 4 }
export const SORT_FIELDS = ['manual', 'priority', 'code', 'updated']
export const DEFAULT_FILTERS = { type: [], priority: [], assignee: [], label: [], sprint: [] }
export const DEFAULT_SORT = { field: 'manual', dir: 'asc' }

// A filter value that selects tickets with no assignee or no sprint.
export const NONE = '\u0000none'

const NONE_RANK = 99

function matchesText(t, q) {
  if (!q) return true
  return `${t.title || ''}\n${t.code || ''}`.toLowerCase().includes(q)
}

// With NONE chosen, a missing value matches as well as any other chosen value.
function matchesOrNone(chosen, value) {
  return chosen.includes(value) || (!value && chosen.includes(NONE))
}

function matchesFilters(t, f) {
  if (f.type?.length && !f.type.includes(t.type)) return false
  if (f.priority?.length && !f.priority.includes(t.priority)) return false
  if (f.assignee?.length && !matchesOrNone(f.assignee, t.assignee)) return false
  if (f.sprint?.length && !matchesOrNone(f.sprint, t.sprint)) return false
  if (f.label?.length && !(t.labels || []).some((l) => f.label.includes(l))) return false
  return true
}

export function filterTickets(tickets, text, filters) {
  const q = (text || '').trim().toLowerCase()
  const f = filters || DEFAULT_FILTERS
  return tickets.filter((t) => matchesText(t, q) && matchesFilters(t, f))
}

function compareCodes(a, b) {
  const ma = /^(.*?)-?(\d+)$/.exec(a || '')
  const mb = /^(.*?)-?(\d+)$/.exec(b || '')
  if (!ma || !mb) return (a || '').localeCompare(b || '')
  if (ma[1] !== mb[1]) return ma[1] < mb[1] ? -1 : 1
  return Number(ma[2]) - Number(mb[2])
}

// Negative timestamp, so ascending order is newest first. Unset sorts last.
function updatedRank(t) {
  const ms = Date.parse(t.updated || '')
  return Number.isNaN(ms) ? Infinity : -ms
}

function compare(field, a, b) {
  if (field === 'priority') return (PRIORITY_RANK[a.priority] ?? NONE_RANK) - (PRIORITY_RANK[b.priority] ?? NONE_RANK)
  if (field === 'code') return compareCodes(a.code, b.code)
  if (field === 'updated') {
    const ra = updatedRank(a)
    const rb = updatedRank(b)
    return ra === rb ? 0 : ra < rb ? -1 : 1
  }
  return 0
}

export function sortTickets(tickets, sort) {
  const { field, dir } = sort || DEFAULT_SORT
  const indexed = tickets.map((t, i) => [t, i])
  if (field === 'manual') {
    if (dir === 'desc') indexed.reverse()
  } else {
    indexed.sort((a, b) => {
      let c = compare(field, a[0], b[0])
      if (dir === 'desc') c = -c
      return c !== 0 ? c : a[1] - b[1]
    })
  }
  return indexed.map((p) => p[0])
}

export function groupByColumn(tickets, columns) {
  return columns
    .filter((c) => !c.hidden)
    .map((c) => ({ name: c.name, resolved: c.resolved, tickets: tickets.filter((t) => t.column === c.name) }))
}
