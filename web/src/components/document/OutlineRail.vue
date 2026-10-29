<script setup>
import { onBeforeUnmount, ref, watch } from 'vue'

// A rail of marks in the left gutter, one per heading of the Markdown shown in scroller, with the
// heading in view marked. Hovering or focusing the rail opens the outline, where a heading is
// picked to scroll to it, opening its document first when that is closed. A document's headings are
// listed once it has loaded. The outline is grouped by the file the headings come from: the ticket,
// each document, and the comments together.
const props = defineProps({ scroller: { type: Object, default: null } })

const LEAST = 3
const headings = ref([])
const groups = ref([])
const active = ref(-1)
let els = []
let observer = null
let frame = 0

const name = (h) => (h.closest('.dk-md')?.dataset.path || '').split('/').pop()

function source(h) {
  const doc = h.closest('.accordion[data-kind]')
  if (doc) return { label: doc.dataset.kind.charAt(0).toUpperCase() + doc.dataset.kind.slice(1), file: name(h) }
  if (h.closest('.dk-thread')) return { label: 'Comments', file: '' }
  return { label: 'Ticket', file: name(h) }
}

function scan() {
  const el = props.scroller
  els = el ? [...el.querySelectorAll('.dk-md :is(h1, h2, h3)')] : []
  headings.value = els.map((h) => ({ text: h.textContent.trim(), level: Number(h.tagName[1]) }))
  const out = []
  els.forEach((h, n) => {
    const s = source(h)
    const last = out[out.length - 1]
    if (last && last.label === s.label && last.file === s.file) last.items.push(n)
    else out.push({ ...s, items: [n] })
  })
  groups.value = out
  track()
}

const closed = (h) => !!h.closest('details:not([open])')

// The heading in view is the last shown one whose top has passed the top of the scroller.
function track() {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    const top = props.scroller?.getBoundingClientRect().top ?? 0
    let at = els.length ? 0 : -1
    els.forEach((h, n) => {
      if (!closed(h) && h.getBoundingClientRect().top - top <= 24) at = n
    })
    active.value = at
  })
}

// A heading in a closed document is laid out only once the document opens, so the scroll waits a frame.
function go(n) {
  const h = els[n]
  if (!h) return
  const doc = closed(h) ? h.closest('details') : null
  if (doc) doc.open = true
  requestAnimationFrame(() => h.scrollIntoView({ block: 'start', behavior: 'smooth' }))
}

watch(
  () => props.scroller,
  (el, old) => {
    observer?.disconnect()
    old?.removeEventListener('scroll', track)
    if (!el) return
    // Documents open, close and load, and a live refresh repaints the text, so the headings are read again on any change.
    observer = new MutationObserver(scan)
    observer.observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] })
    el.addEventListener('scroll', track, { passive: true })
    scan()
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  observer?.disconnect()
  props.scroller?.removeEventListener('scroll', track)
  cancelAnimationFrame(frame)
})
</script>

<template>
  <nav v-if="headings.length >= LEAST" class="dk-outline" aria-label="Outline">
    <div class="dk-outline-rail" tabindex="0" aria-label="Outline, focus to list the headings">
      <div v-for="g in groups" :key="g.label + g.file" class="marks">
        <span v-for="n in g.items" :key="n" :class="['mark', `l${headings[n].level}`, { on: n === active }]"></span>
      </div>
    </div>
    <div class="dk-outline-pop">
      <section v-for="g in groups" :key="g.label + g.file" class="grp" :aria-label="g.label">
        <p class="grp-head" :title="g.file || undefined"><b>{{ g.label }}</b><span v-if="g.file">{{ g.file }}</span></p>
        <button
          v-for="n in g.items"
          :key="n"
          type="button"
          :class="[`l${headings[n].level}`, { on: n === active }]"
          :aria-current="n === active ? 'location' : undefined"
          @click="go(n)"
        >
          {{ headings[n].text }}
        </button>
      </section>
    </div>
  </nav>
</template>
