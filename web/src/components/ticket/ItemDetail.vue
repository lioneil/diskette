<script setup>
import { useTemplateRef } from 'vue';
import { useRoute } from 'vue-router';
import IconInfo from '@/components/icons/IconInfo.vue';
import IconLink from '@/components/icons/IconLink.vue';
import IconSearch from '@/components/icons/IconSearch.vue';
import IconX from '@/components/icons/IconX.vue';
import Markdown from '@/components/document/Markdown.vue';
import DocSection from '@/components/document/DocSection.vue';
import Button from '@/components/controls/Button.vue';
import CopyButton from '@/components/controls/CopyButton.vue';
import OutlineRail from '@/components/document/OutlineRail.vue';
import TypeGlyph from './TypeGlyph.vue';
import TicketMeta from './TicketMeta.vue';
import TicketTitle from './TicketTitle.vue';
import TicketLinks from '@/components/ticket/TicketLinks.vue';
import TicketComments from '@/components/ticket/TicketComments.vue';
import { useFocusTrap } from '@/composables/useFocusTrap.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useResizablePanel } from '@/composables/useResizablePanel.js';
import { useTicketPanel } from '@/composables/useTicketPanel.js';

// The ticket panel: it slides over the board's right side, or rises as a sheet on a phone. It
// shows one ticket in full. Closing is left to the board, which owns the route and the focus.
const props = defineProps({ code: { type: String, required: true } });
const emit = defineEmits(['close']);

const route = useRoute();
const { isAnyOpen } = useOverlay();

const panel = useTemplateRef('panel');
const bodyEl = useTemplateRef('bodyEl');
const closeBtn = useTemplateRef('closeBtn');

const {
  ticket: shown,
  notFound,
  error,
  root,
  docs,
  writes,
  copyLink,
  copyPath,
} = useTicketPanel(props, () => emit('close'), {
  closeBtn,
  bodyEl,
});
const { width, max, min, initial, dragging, onDown, onMove, onUp, onResizeKey, setWidth } = useResizablePanel(panel, {
  storageKey: 'diskette.drawer.width',
  min: 360,
  initial: 480,
  gap: 160,
});

useFocusTrap(panel, () => !isAnyOpen.value);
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
        <CopyButton class="sm" data-tip="Copy file path" aria-label="Copy the ticket's file path" :copy="copyPath" />
        <CopyButton
          class="sm"
          :icon="IconLink"
          data-tip="Copy link"
          aria-label="Copy link to this ticket"
          :copy="copyLink"
        />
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
        <div class="actions"><Button variant="outline" size="sm" to="/board">Back to the board</Button></div>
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
        <TicketTitle :ticket="shown" :writes="writes" />
        <TicketMeta :ticket="shown" :writes="writes" />
        <div class="kd-sec">
          <Markdown v-if="shown.body?.trim()" :source="shown.body" :path="shown.path" :root="root" />
          <div v-else class="dk-md dk-empty">
            No description. Add one with <code>diskette edit {{ shown.code }} --body</code>.
          </div>
        </div>
        <div v-if="shown.links?.length" class="kd-sec">
          <h5>
            Links <em>{{ shown.links.length }}</em>
          </h5>
          <TicketLinks :links="shown.links" />
        </div>
        <div v-if="docs.length" class="kd-sec">
          <h5>
            Documents <em>{{ docs.length }}</em>
          </h5>
          <div class="dk-docs">
            <DocSection v-for="d in docs" :key="d.path" :doc="d" :root="root" :target="route.query.doc === d.path" />
          </div>
        </div>
        <div class="kd-sec">
          <h5>
            Comments <em>{{ shown.comments?.length || 0 }}</em>
          </h5>
          <TicketComments :code="shown.code" :comments="shown.comments || []" :root="root" />
          <p class="info-note dk-cli-hint">
            <IconInfo /><span>Comments are added from the CLI or by an agent for now.</span>
          </p>
        </div>
      </template>
    </div>
  </aside>
</template>

<style scoped>
/* ---------- Ticket drawer ---------- */
.dk-drawer.dock-panel {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: min(var(--dk-drawer-w, 480px), 100%);
  z-index: 3;
  box-shadow: var(--shadow-panel);
}
.dk-drawer.dk-entering {
  animation: dk-drawer-in var(--dur) var(--ease-out);
}
.dk-drawer.dk-leaving {
  animation: dk-drawer-out 140ms var(--ease) forwards;
}
@keyframes dk-drawer-in {
  from {
    opacity: 0;
    transform: translateX(24px);
  }
}
@keyframes dk-drawer-out {
  to {
    opacity: 0;
    transform: translateX(24px);
  }
}

/* Drag the left edge to resize; arrow keys work when the edge has focus */
.dk-resize {
  position: absolute;
  top: 0;
  bottom: 0;
  left: -5px;
  width: 10px;
  z-index: 1;
  cursor: col-resize;
  touch-action: none;
}
.dk-resize::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 4px;
  width: 2px;
  background: transparent;
  transition: background var(--dur-fast) var(--ease);
}
.dk-resize:hover::after,
.dk-resize:focus-visible::after,
.dk-resize.active::after {
  background: var(--accent);
}
.dk-resize:focus-visible {
  outline: none;
}
.dk-drawer .grabber {
  display: none;
}
/* Same height as the board header beside it, so their bottom borders line up */
.dk-drawer .drawer-head {
  min-height: 55px;
  flex-shrink: 0;
  gap: 6px;
  padding: 0 10px 0 18px;
}
.dk-dcode {
  font-size: var(--fs-md);
  font-weight: 600;
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
  flex: 1;
}
.dk-drawer .drawer-body {
  padding: 16px 22px 28px;
}
.dk-drawer :deep(.kd-title) {
  font-size: var(--fs-title);
  margin: 0 0 16px;
}
.dk-drawer .kd-grid {
  grid-template-columns: 96px 1fr;
  gap: 8px 12px;
}
.dk-drawer .kd-grid :deep(dd) {
  font-size: var(--fs-md);
}
.dk-drawer .kd-grid :deep(.dim) {
  color: var(--text-dim);
}
.dk-drawer .kd-grid :deep(a) {
  text-decoration: none;
}
.dk-drawer .kd-grid :deep(a:hover) {
  text-decoration: underline;
}
/* Also styles headings in rendered documents inside a section */
.dk-drawer .kd-sec h5 em,
.dk-drawer .kd-sec :deep(h5 em) {
  margin-left: 6px;
  margin-right: auto;
}

/* Panel header tooltips open downward and keep to the right edge */
.dk-drawer .drawer-head [data-tip]::after {
  top: calc(100% + 8px);
  bottom: auto;
  left: auto;
  right: 0;
  transform: translate(0, -4px);
}
.dk-drawer .drawer-head [data-tip]:hover::after,
.dk-drawer .drawer-head [data-tip]:focus-visible::after {
  transform: none;
}

.dk-doc-body {
  padding: 4px 0 6px;
}
.dk-doc-body .sk {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dk-doc-body .sk .skeleton {
  height: 11px;
}
.dk-cli-hint {
  margin: 14px 0 0;
}

/* The note for a ticket with no description reads like rendered Markdown text */
.dk-md {
  font-size: var(--fs-ui);
  line-height: 1.6;
  color: var(--text);
  overflow-wrap: anywhere;
}
.dk-md code {
  font-family: var(--font-mono);
  font-size: 0.86em;
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 5px;
  padding: 0 4px;
}
.dk-md.dk-empty {
  color: var(--text-dim);
}
.dk-outline + .drawer-body {
  padding-left: 34px;
}

@media (max-width: 760px) {
  /* On a phone the ticket panel is a bottom sheet over a fixed scrim */
  .dk-drawer.dock-panel {
    position: fixed;
    top: auto;
    left: 0;
    right: 0;
    bottom: 0;
    width: auto;
    height: 88dvh;
    z-index: var(--z-sheet);
    border-left: 0;
    border-top: 1px solid var(--border);
    border-radius: var(--radius-dialog) var(--radius-dialog) 0 0;
    box-shadow: 0 -12px 40px rgba(0, 0, 0, 0.18);
  }
  .dk-drawer.dk-entering {
    animation-name: dk-sheet-in;
  }
  .dk-drawer.dk-leaving {
    animation-name: dk-sheet-out;
  }
  .dk-resize {
    display: none;
  }
  .dk-drawer .grabber {
    display: block;
    width: 36px;
    height: 4px;
    border-radius: 4px;
    background: var(--border-strong);
    margin: 8px auto 0;
    flex-shrink: 0;
  }
  .dk-drawer .drawer-head {
    min-height: 46px;
  }
  .dk-drawer .drawer-body {
    padding: 14px 18px calc(24px + env(safe-area-inset-bottom));
  }
  .dk-drawer :deep(.kd-title) {
    font-size: var(--fs-title-sm);
  }
  .dk-drawer .kd-grid {
    grid-template-columns: 84px 1fr;
  }
}
</style>
