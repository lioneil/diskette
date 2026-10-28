// Resolves a relative Markdown link found in a ticket document to a board
// route, a project file URL, an external URL or an in-page anchor. Pure: no DOM.

const CODE = '([A-Za-z][A-Za-z0-9]*-\\d+)'

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function trimSlashes(s) {
  return s.replace(/^\/+|\/+$/g, '')
}

// The path prefix for a tickets root; a project rooted at its folder has none.
function prefixFor(root) {
  const trimmed = trimSlashes(root)
  return trimmed === '' || trimmed === '.' ? '' : `${escapeRegExp(trimmed)}/`
}

// <root>/<column>/<CODE>/<CODE>-ticket-<slug>.md
function ticketFileFor(root) {
  return new RegExp(`^${prefixFor(root)}[^/]+/${CODE}/\\1-ticket-.+\\.md$`)
}

// <root>/<column>/<CODE>/<file>.md, any document that belongs to a ticket.
// A local-kind document sits one folder deeper: <root>/<column>/<CODE>/<kind>/<file>.md.
function ticketDocFor(root) {
  return new RegExp(`^${prefixFor(root)}[^/]+/${CODE}/(?:[^/]+/)?[^/]+\\.md$`)
}

// POSIX join and normalise. Parent segments that climb above the start are dropped.
function normalise(path) {
  const out = []
  for (const part of path.split('/')) {
    if (part === '' || part === '.') continue
    if (part === '..') out.pop()
    else out.push(part)
  }
  return out.join('/')
}

export function resolveLink(href, fromPath, root) {
  if (href.startsWith('#')) {
    let fragment = href.slice(1)
    try { fragment = decodeURIComponent(fragment) } catch { /* keep the raw text */ }
    return { anchor: fragment }
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('//')) return { external: href }

  const hash = href.indexOf('#')
  let target = hash === -1 ? href : href.slice(0, hash)
  const anchor = hash === -1 ? '' : href.slice(hash + 1)
  try { target = decodeURIComponent(target) } catch { /* keep the raw text */ }

  const dir = fromPath.includes('/') ? fromPath.slice(0, fromPath.lastIndexOf('/')) : ''
  const path = normalise(target.startsWith('/') ? target : `${dir}/${target}`)

  const withAnchor = (r) => (anchor ? { ...r, anchor } : r)

  const ticket = ticketFileFor(root).exec(path)
  if (ticket) return withAnchor({ route: `/board/${ticket[1]}` })

  const doc = ticketDocFor(root).exec(path)
  if (doc) return withAnchor({ route: `/board/${doc[1]}`, doc: path })

  const encoded = path.split('/').map(encodeURIComponent).join('/')
  return { href: `/files/${encoded}${anchor ? `#${anchor}` : ''}` }
}
