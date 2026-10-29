<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import { useRouter } from 'vue-router'
import { resolveLink } from '../../lib/links.js'

// Renders the Markdown of a ticket file. The text can hold raw HTML, so the output is sanitised
// before it is inserted. Links and images are then resolved against the file the text came from:
// a link to a ticket or one of its documents navigates inside the app, a link to a project file
// opens that file, and only http, https and mailto links leave the app. Any other scheme becomes
// plain text.
const props = defineProps({
  source: { type: String, default: '' },
  // The project-relative path of the file the text came from, which relative links resolve against.
  path: { type: String, default: '' },
  // The tickets root, such as docs/dev.
  root: { type: String, default: '' },
})

const router = useRouter()
const host = ref(null)
const SAFE_EXTERNAL = /^(https?:|mailto:)/i
let turn = 0
let diagram = 0
// The message of the stub that stands in for the diagram engines the build leaves out (stubs/mermaid-unavailable.js).
const UNAVAILABLE = 'This diagram type is not available in the board.'

// A leading YAML front matter block is data about the file, not part of its text.
function stripFrontmatter(text) {
  const m = /^---\r?\n[\s\S]*?\r?\n---[ \t]*\r?\n?/.exec(text)
  return m ? text.slice(m[0].length) : text
}

function slug(text) {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s+/g, '-')
}

function rewriteLinks(frag) {
  for (const a of frag.querySelectorAll('a[href]')) {
    const r = resolveLink(a.getAttribute('href'), props.path, props.root)
    if (r.route) {
      const to = router.resolve({ path: r.route, query: r.doc ? { doc: r.doc } : {} })
      a.setAttribute('href', to.href)
      a.dataset.route = to.fullPath
      a.removeAttribute('target')
    } else if (r.href) {
      a.setAttribute('href', r.href)
      a.setAttribute('target', '_blank')
      a.setAttribute('rel', 'noopener')
    } else if (r.external && SAFE_EXTERNAL.test(r.external)) {
      a.setAttribute('target', '_blank')
      a.setAttribute('rel', 'noopener')
    } else if (r.external) {
      const span = a.ownerDocument.createElement('span')
      span.className = 'dk-inert-link'
      span.append(...a.childNodes)
      a.replaceWith(span)
    } else {
      a.dataset.jump = r.anchor
    }
  }
}

function rewriteImages(frag) {
  for (const img of frag.querySelectorAll('img[src]')) {
    const r = resolveLink(img.getAttribute('src'), props.path, props.root)
    if (r.href) img.setAttribute('src', r.href)
    else if (!(r.external && /^https?:/i.test(r.external))) img.removeAttribute('src')
    img.setAttribute('loading', 'lazy')
  }
}

// Headings carry the anchor that a link to #heading names. It is a data attribute, not an id, so
// two documents on one page never share an id.
function anchorHeadings(frag) {
  const seen = new Map()
  for (const h of frag.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
    const base = slug(h.textContent)
    const n = seen.get(base) || 0
    seen.set(base, n + 1)
    h.dataset.anchor = n ? `${base}-${n}` : base
  }
}

function dark() {
  const set = document.documentElement.dataset.theme
  return set ? set === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches
}

// Mermaid is large, so it loads only when the text holds a diagram.
async function renderDiagrams(el, mine) {
  const blocks = [...el.querySelectorAll('code.language-mermaid')]
  if (!blocks.length) return
  const { default: mermaid } = await import('mermaid')
  if (mine !== turn) return
  // The layout is dagre because Mermaid's own default is ELK, which the build leaves out.
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: dark() ? 'dark' : 'default',
    layout: 'dagre',
    suppressErrorRendering: true,
  })
  for (const code of blocks) {
    try {
      const { svg } = await mermaid.render(`dk-diagram-${++diagram}`, code.textContent)
      if (mine !== turn) return
      const fig = document.createElement('div')
      fig.className = 'mermaid'
      fig.innerHTML = svg
      ;(code.closest('pre') || code).replaceWith(fig)
    } catch (err) {
      // A diagram that does not parse stays as its source. One whose engine the board leaves out says so.
      if (mine !== turn) return
      if (err?.message === UNAVAILABLE) {
        const note = document.createElement('p')
        note.className = 'dk-diagram-note'
        note.textContent = UNAVAILABLE
        ;(code.closest('pre') || code).after(note)
      }
    }
  }
}

function paint() {
  const el = host.value
  if (!el) return
  const mine = ++turn
  const dirty = marked.parse(stripFrontmatter(props.source), { gfm: true, async: false })
  const frag = DOMPurify.sanitize(dirty, {
    RETURN_DOM_FRAGMENT: true,
    FORBID_TAGS: ['style', 'form', 'video', 'audio', 'source'],
    FORBID_ATTR: ['style', 'srcset', 'data-route', 'data-jump', 'data-anchor'],
  })
  rewriteLinks(frag)
  rewriteImages(frag)
  anchorHeadings(frag)
  el.replaceChildren(frag)
  renderDiagrams(el, mine)
}

function onClick(e) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  const a = e.target.closest?.('a')
  if (!a || !host.value.contains(a)) return
  if (a.dataset.route) {
    e.preventDefault()
    router.push(a.dataset.route)
  } else if (a.dataset.jump !== undefined) {
    e.preventDefault()
    const name = CSS.escape(a.dataset.jump)
    host.value.querySelector(`[data-anchor="${name}"], [id="${name}"]`)?.scrollIntoView({ block: 'start' })
  }
}

onMounted(paint)
watch(() => [props.source, props.path, props.root], paint)
onBeforeUnmount(() => {
  turn++
})
</script>

<template>
  <div ref="host" class="dk-md" :data-path="path" @click="onClick"></div>
</template>
