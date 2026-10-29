<script setup>
import { useTemplateRef } from 'vue'
import { useRoute } from 'vue-router'
import IconInfo from '@/components/icons/IconInfo.vue'
import IconLink from '@/components/icons/IconLink.vue'
import IconSearch from '@/components/icons/IconSearch.vue'
import IconX from '@/components/icons/IconX.vue'
import Markdown from '@/components/document/Markdown.vue'
import DocSection from '@/components/document/DocSection.vue'
import Button from '@/components/controls/Button.vue'
import CopyButton from '@/components/controls/CopyButton.vue'
import OutlineRail from '@/components/document/OutlineRail.vue'
import TypeGlyph from './TypeGlyph.vue'
import TicketMeta from './TicketMeta.vue'
import TicketLinks from '@/components/ticket/TicketLinks.vue'
import TicketComments from '@/components/ticket/TicketComments.vue'
import { useFocusTrap } from '@/composables/useFocusTrap.js'
import { useResizablePanel } from '@/composables/useResizablePanel.js'
import { useTicketPanel } from '@/composables/useTicketPanel.js'

// The ticket panel: it slides over the board's right side, or rises as a sheet on a phone. It
// shows one ticket in full. Closing is left to the board, which owns the route and the focus.
const props = defineProps({ code: { type: String, required: true } })
const emit = defineEmits(['close'])

const route = useRoute()

const panel = useTemplateRef('panel')
const bodyEl = useTemplateRef('bodyEl')
const closeBtn = useTemplateRef('closeBtn')

const { ticket: shown, notFound, error, root, docs, copyLink, copyPath } = useTicketPanel(props, emit, {
  closeBtn,
  bodyEl,
})
const { width, max, min, initial, dragging, onDown, onMove, onUp, onResizeKey, setWidth } = useResizablePanel(panel, {
  storageKey: 'diskette.drawer.width',
  min: 360,
  initial: 480,
  gap: 160,
})

useFocusTrap(panel, () => true)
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
      :aria-valuemin="min"
      :aria-valuemax="max"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
      @dblclick="setWidth(initial, true)"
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
          :copy="copyPath"
        />
        <CopyButton class="sm" :icon="IconLink" data-tip="Copy link" aria-label="Copy link to this ticket" :copy="copyLink" />
      </template>
      <Button ref="closeBtn" icon-only aria-label="Close ticket" @click="emit('close')">
        <IconX />
      </Button>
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
            <DocSection v-for="d in docs" :key="d.path" :doc="d" :root="root" :target="route.query.doc === d.path" />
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
