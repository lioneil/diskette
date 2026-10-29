<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import IconInfo from '@/components/icons/IconInfo.vue'
import IconLink from '@/components/icons/IconLink.vue'
import IconSearch from '@/components/icons/IconSearch.vue'
import IconX from '@/components/icons/IconX.vue'
import Markdown from '@/components/document/Markdown.vue'
import DocSection from '@/components/document/DocSection.vue'
import CopyButton from '@/components/controls/CopyButton.vue'
import OutlineRail from '@/components/document/OutlineRail.vue'
import TypeGlyph from './TypeGlyph.vue'
import TicketMeta from './TicketMeta.vue'
import TicketLinks from '@/components/ticket/TicketLinks.vue'
import TicketComments from '@/components/ticket/TicketComments.vue'
import { useTicket } from '@/composables/useTicket.js'
import { useCopy } from '@/composables/useCopy.js'
import { useFocusTrap } from '@/composables/useFocusTrap.js'
import { useLiveUpdates } from '@/composables/useLiveUpdates.js'

// The ticket panel: it slides over the board's right side, or rises as a sheet on a phone. It
// shows one ticket in full. Closing is left to the board, which owns the route and the focus.
const props = defineProps({ code: { type: String, required: true } })
const emit = defineEmits(['close'])

const route = useRoute()
const { ticket, notFound, error, load } = useTicket()
const { copyPath, copyTicketLink } = useCopy()

const copyLink = () => copyTicketLink(props.code)

const panel = ref(null)
const bodyEl = ref(null)
const closeBtn = ref(null)

// The ticket on screen is the one asked for; until it arrives the panel shows a skeleton.
const shown = computed(() => (ticket.value?.code === props.code ? ticket.value : null))
// Documents and comments resolve their links against the tickets root, which is the ticket file's
// path without its column folder, ticket folder and file name.
const root = computed(() => (shown.value ? shown.value.path.split('/').slice(0, -3).join('/') : ''))
// A spec is read before its plan, so those two lead; other documents keep the server's file name order.
const RANK = { spec: 0, plan: 1 }
const docs = computed(() => [...(shown.value?.docs || [])].sort((a, b) => (RANK[a.kind] ?? 2) - (RANK[b.kind] ?? 2)))

watch(
  () => props.code,
  (code) => {
    if (bodyEl.value) bodyEl.value.scrollTop = 0
    load(code)
    // Following a ticket link inside the drawer removes the clicked link, which drops focus to the body.
    if (closeBtn.value) nextTick(() => closeBtn.value?.focus({ preventScroll: true }))
  },
  { immediate: true },
)

// A change to this ticket on disk fetches it again; the panel keeps its scroll position because the
// ticket on screen is replaced in place.
const { refreshed } = useLiveUpdates()
watch(refreshed, () => load(props.code))

// ---------- Width ----------
// The left edge drags, and with focus the arrow keys step it. The width is kept in this browser.
const MIN = 360
const DEFAULT = 480
const KEY = 'diskette.drawer.width'

function stored() {
  try {
    return Number(localStorage.getItem(KEY)) || DEFAULT
  } catch {
    return DEFAULT
  }
}

const viewport = ref(window.innerWidth)
const max = computed(() => Math.max(MIN, viewport.value - 160))
const wanted = ref(stored())
const width = computed(() => Math.round(Math.max(MIN, Math.min(max.value, wanted.value))))
const dragging = ref(false)
let dragRight = 0
let grabbed = 0

function setWidth(w, save) {
  wanted.value = Math.max(MIN, Math.min(max.value, w))
  if (!save) return
  try {
    localStorage.setItem(KEY, String(width.value))
  } catch {
    // storage unavailable: the width lasts until the page closes
  }
}

function onDown(e) {
  if (e.button !== 0) return
  e.preventDefault()
  e.currentTarget.setPointerCapture(e.pointerId)
  const rect = panel.value.getBoundingClientRect()
  dragRight = rect.right
  // keep the edge under the pointer at the spot where it was grabbed
  grabbed = e.clientX - rect.left
  dragging.value = true
  document.body.classList.add('dk-resizing')
}

function onMove(e) {
  if (dragging.value) setWidth(dragRight - (e.clientX - grabbed), false)
}

function onUp() {
  if (!dragging.value) return
  dragging.value = false
  document.body.classList.remove('dk-resizing')
  setWidth(width.value, true)
}

function onResizeKey(e) {
  const step = e.shiftKey ? 96 : 24
  if (e.key === 'ArrowLeft') setWidth(width.value + step, true)
  else if (e.key === 'ArrowRight') setWidth(width.value - step, true)
  else if (e.key === 'Home') setWidth(MIN, true)
  else if (e.key === 'End') setWidth(max.value, true)
  else return
  e.preventDefault()
}

const onWindowResize = () => {
  viewport.value = window.innerWidth
}

function onEscape(e) {
  if (e.key === 'Escape' && !e.defaultPrevented) {
    e.preventDefault()
    emit('close')
  }
}

useFocusTrap(panel, () => true)

onMounted(() => {
  window.addEventListener('resize', onWindowResize)
  document.addEventListener('keydown', onEscape)
  nextTick(() => closeBtn.value?.focus({ preventScroll: true }))
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', onWindowResize)
  document.removeEventListener('keydown', onEscape)
  document.body.classList.remove('dk-resizing')
})
</script>

<template>
  <aside
    ref="panel"
    class="dock-panel dk-drawer"
    role="dialog"
    aria-modal="true"
    :aria-label="`Ticket ${code}`"
    :style="{ '--dk-drawer-w': `${width}px` }"
  >
    <div
      class="dk-resize"
      :class="{ active: dragging }"
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize the ticket panel"
      tabindex="0"
      :aria-valuenow="width"
      :aria-valuemin="MIN"
      :aria-valuemax="max"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
      @dblclick="setWidth(DEFAULT, true)"
      @keydown="onResizeKey"
    ></div>
    <div class="grabber"></div>
    <div class="drawer-head">
      <TypeGlyph v-if="shown" :type="shown.type" />
      <span class="dk-dcode">{{ code }}</span>
      <template v-if="shown">
        <CopyButton
          class="sm"
          data-tip="Copy file path"
          aria-label="Copy the ticket's file path"
          :copy="() => copyPath(shown.path)"
        />
        <CopyButton class="sm" :icon="IconLink" data-tip="Copy link" aria-label="Copy link to this ticket" :copy="copyLink" />
      </template>
      <button ref="closeBtn" class="btn ghost icon-only sm" type="button" aria-label="Close ticket" @click="emit('close')">
        <IconX />
      </button>
    </div>

    <OutlineRail v-if="shown" :scroller="bodyEl" />
    <div ref="bodyEl" class="drawer-body">
      <div v-if="notFound" class="empty">
        <div class="glyph"><IconSearch /></div>
        <p class="t">No ticket {{ code }}</p>
        <p>No ticket has this code. It may never have existed.</p>
        <div class="actions"><router-link class="btn outline sm" to="/board">Back to the board</router-link></div>
      </div>
      <div v-else-if="error" class="callout error" role="alert">
        <span class="callout-title">{{ error.message }}</span>
        <span v-if="error.hint" class="callout-body">{{ error.hint }}</span>
      </div>
      <div v-else-if="!shown" class="dk-doc-body" aria-busy="true">
        <div class="sk">
          <div class="skeleton" style="height: 24px; width: 70%"></div>
          <div class="skeleton"></div>
          <div class="skeleton" style="width: 92%"></div>
          <div class="skeleton" style="width: 70%"></div>
        </div>
      </div>
      <template v-else>
        <h2 class="kd-title">{{ shown.title }}</h2>
        <TicketMeta :ticket="shown" />
        <div class="kd-sec">
          <Markdown v-if="shown.body?.trim()" :source="shown.body" :path="shown.path" :root="root" />
          <div v-else class="dk-md dk-empty">No description. Add one with <code>diskette edit {{ shown.code }} --body</code>.</div>
        </div>
        <div v-if="shown.links?.length" class="kd-sec">
          <h5>Links <em>{{ shown.links.length }}</em></h5>
          <TicketLinks :links="shown.links" />
        </div>
        <div v-if="docs.length" class="kd-sec">
          <h5>Documents <em>{{ docs.length }}</em></h5>
          <div class="dk-docs">
            <DocSection v-for="d in docs":key="d.path" :doc="d" :root="root" :target="route.query.doc === d.path" />
          </div>
        </div>
        <div class="kd-sec">
          <h5>Comments <em>{{ shown.comments?.length || 0 }}</em></h5>
          <TicketComments :code="shown.code" :comments="shown.comments || []" :root="root" />
          <p class="info-note dk-cli-hint"><IconInfo /><span>Comments are added from the CLI or by an agent for now.</span></p>
        </div>
      </template>
    </div>
  </aside>
</template>
