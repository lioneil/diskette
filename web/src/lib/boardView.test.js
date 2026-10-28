import { describe, expect, it } from 'vitest'
import { DEFAULT_FILTERS, DEFAULT_SORT, filterTickets, groupByColumn, sortTickets } from './boardView.js'

const t = (code, extra = {}) => ({ code, title: `Ticket ${code}`, column: 'todo', type: 'feature', priority: 'Medium', labels: [], ...extra })

const tickets = [
  t('ABC-0010', { title: 'Export the Report', type: 'bug', priority: 'Low', assignee: 'ana', labels: ['api'], sprint: 'S1', updated: '2026-01-01T00:00:00Z' }),
  t('ABC-0002', { title: 'Login page', priority: 'Highest', assignee: 'ben', labels: ['ui', 'api'], sprint: 'S2', updated: '2026-03-01T00:00:00Z' }),
  t('ABC-0005', { title: 'Cache', priority: undefined, updated: '2026-02-01T00:00:00Z' }),
]
const codes = (list) => list.map((x) => x.code)

describe('filterTickets', () => {
  it('matches the text against code and title, ignoring case', () => {
    expect(codes(filterTickets(tickets, 'export', DEFAULT_FILTERS))).toEqual(['ABC-0010'])
    expect(codes(filterTickets(tickets, 'abc-0002', DEFAULT_FILTERS))).toEqual(['ABC-0002'])
  })

  it('keeps everything for empty text and empty filters', () => {
    expect(filterTickets(tickets, '', DEFAULT_FILTERS)).toHaveLength(3)
  })

  it('narrows by each filter', () => {
    expect(codes(filterTickets(tickets, '', { ...DEFAULT_FILTERS, type: ['bug'] }))).toEqual(['ABC-0010'])
    expect(codes(filterTickets(tickets, '', { ...DEFAULT_FILTERS, priority: ['Highest'] }))).toEqual(['ABC-0002'])
    expect(codes(filterTickets(tickets, '', { ...DEFAULT_FILTERS, assignee: ['ana'] }))).toEqual(['ABC-0010'])
    expect(codes(filterTickets(tickets, '', { ...DEFAULT_FILTERS, label: ['ui'] }))).toEqual(['ABC-0002'])
    expect(codes(filterTickets(tickets, '', { ...DEFAULT_FILTERS, sprint: ['S1'] }))).toEqual(['ABC-0010'])
  })

  it('does not mutate the default filters', () => {
    expect(DEFAULT_FILTERS).toEqual({ type: [], priority: [], assignee: [], label: [], sprint: [] })
  })
})

describe('sortTickets', () => {
  it('keeps the server order for manual', () => {
    expect(DEFAULT_SORT).toEqual({ field: 'manual', dir: 'asc' })
    expect(codes(sortTickets(tickets, DEFAULT_SORT))).toEqual(['ABC-0010', 'ABC-0002', 'ABC-0005'])
  })

  it('puts Highest first and unset last for priority', () => {
    expect(codes(sortTickets(tickets, { field: 'priority', dir: 'asc' }))).toEqual(['ABC-0002', 'ABC-0010', 'ABC-0005'])
  })

  it('orders codes numerically', () => {
    expect(codes(sortTickets(tickets, { field: 'code', dir: 'asc' }))).toEqual(['ABC-0002', 'ABC-0005', 'ABC-0010'])
  })

  it('puts the newest first for updated', () => {
    expect(codes(sortTickets(tickets, { field: 'updated', dir: 'asc' }))).toEqual(['ABC-0002', 'ABC-0005', 'ABC-0010'])
  })

  it('does not mutate its input', () => {
    const before = codes(tickets)
    sortTickets(tickets, { field: 'code', dir: 'asc' })
    expect(codes(tickets)).toEqual(before)
  })
})

describe('groupByColumn', () => {
  const columns = [
    { name: 'backlog', resolved: false, hidden: false },
    { name: 'todo', resolved: false, hidden: false },
    { name: 'archive', resolved: true, hidden: true },
    { name: 'done', resolved: true, hidden: false },
  ]

  it('drops hidden columns and keeps config order with empty columns present', () => {
    const groups = groupByColumn([t('ABC-0001', { column: 'todo' }), t('ABC-0002', { column: 'archive' })], columns)
    expect(groups.map((g) => g.name)).toEqual(['backlog', 'todo', 'done'])
    expect(groups.map((g) => g.resolved)).toEqual([false, false, true])
    expect(groups.map((g) => codes(g.tickets))).toEqual([[], ['ABC-0001'], []])
  })
})
