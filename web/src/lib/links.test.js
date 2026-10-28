import { describe, expect, it } from 'vitest'
import { resolveLink, TICKET_FILE } from './links.js'

const root = 'docs/dev'
const from = 'docs/dev/backlog/ABC-0001/ABC-0001-ticket-first.md'

describe('resolveLink', () => {
  it('routes a sibling ticket file to its board page', () => {
    expect(resolveLink('../ABC-0002/ABC-0002-ticket-second.md', from, root)).toEqual({ route: '/board/ABC-0002' })
  })

  it('routes a ticket in another column to its board page', () => {
    const other = 'docs/dev/todo/ABC-0003/ABC-0003-ticket-third.md'
    expect(resolveLink('../../todo/ABC-0002/ABC-0002-ticket-second.md', from, root)).toEqual({ route: '/board/ABC-0002' })
    expect(resolveLink('../../backlog/ABC-0001/ABC-0001-ticket-first.md', other, root)).toEqual({ route: '/board/ABC-0001' })
  })

  it('routes a document in the ticket folder to the ticket with the document named', () => {
    expect(resolveLink('ABC-0001-spec-first.md', from, root)).toEqual({
      route: '/board/ABC-0001',
      doc: 'docs/dev/backlog/ABC-0001/ABC-0001-spec-first.md',
    })
  })

  it('serves other project files from the files endpoint', () => {
    expect(resolveLink('artifacts/shot.png', from, root)).toEqual({ href: '/files/docs/dev/backlog/ABC-0001/artifacts/shot.png' })
    expect(resolveLink('../../../wiki/home.md', from, root)).toEqual({ href: '/files/docs/wiki/home.md' })
  })

  it('leaves external links and in-page anchors alone', () => {
    expect(resolveLink('https://example.com/x', from, root)).toEqual({ external: 'https://example.com/x' })
    expect(resolveLink('#goal', from, root)).toEqual({ anchor: 'goal' })
  })

  it('keeps the fragment of a document link', () => {
    expect(resolveLink('ABC-0001-spec-first.md#goal', from, root)).toEqual({
      route: '/board/ABC-0001',
      doc: 'docs/dev/backlog/ABC-0001/ABC-0001-spec-first.md',
      anchor: 'goal',
    })
  })

  it('drops parent segments that climb above the project folder', () => {
    const r = resolveLink('../../../../../../etc/passwd', from, root)
    expect(r).toEqual({ href: '/files/etc/passwd' })
    expect(r.href).not.toContain('..')
  })
})

describe('TICKET_FILE', () => {
  it('matches a ticket file under the root and nothing else', () => {
    expect(TICKET_FILE.test('docs/dev/backlog/ABC-0001/ABC-0001-ticket-first.md')).toBe(true)
    expect(TICKET_FILE.test('docs/dev/backlog/ABC-0001/ABC-0001-spec-first.md')).toBe(false)
    expect(TICKET_FILE.test('docs/wiki/ABC-0001/ABC-0001-ticket-first.md')).toBe(false)
  })
})
