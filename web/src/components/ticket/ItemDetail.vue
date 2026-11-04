<script setup>
import { computed, useTemplateRef } from 'vue';
import IconNotebookPen from '@/components/icons/IconNotebookPen.vue';
import IconSearch from '@/components/icons/IconSearch.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import IconX from '@/components/icons/IconX.vue';
import DocumentDrawer from '@/components/document/DocumentDrawer.vue';
import DocSection from '@/components/document/DocSection.vue';
import Button from '@/components/controls/Button.vue';
import DrawerPanel from '@/components/shells/DrawerPanel.vue';
import SkeletonLines from '@/components/controls/SkeletonLines.vue';
import CliHint from './CliHint.vue';
import SectionEmpty from './SectionEmpty.vue';
import CopyButton from '@/components/controls/CopyButton.vue';
import OutlineRail from '@/components/document/OutlineRail.vue';
import TypeGlyph from './TypeGlyph.vue';
import TicketMenu from './TicketMenu.vue';
import TicketMeta from './TicketMeta.vue';
import TicketTitle from './TicketTitle.vue';
import BodyEditor from '@/components/ticket/BodyEditor.vue';
import TicketOffline from '@/components/ticket/TicketOffline.vue';
import TicketLinks from '@/components/ticket/TicketLinks.vue';
import TicketComments from '@/components/ticket/TicketComments.vue';
import { useAddDocumentModal } from '@/composables/useAddDocumentModal.js';
import { useCoverFocus } from '@/composables/useCoverFocus.js';
import { useDrawerShortcuts } from '@/composables/useDrawerShortcuts.js';
import { useDrawerStack } from '@/composables/useDrawerStack.js';
import { useFocusTrap } from '@/composables/useFocusTrap.js';
import { useMeta } from '@/composables/useMeta.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useTicketPanel } from '@/composables/useTicketPanel.js';

// The ticket panel: it slides over the board's right side, or rises as a sheet on a phone. It
// shows one ticket in full. Closing is left to the board, which owns the route and the focus.
const props = defineProps({ code: { type: String, required: true } });
const emit = defineEmits(['close']);

const { isAnyOpen } = useOverlay();
const { canWrite } = useMeta();
const { open: openDocument } = useAddDocumentModal();

const drawer = useTemplateRef('drawer');
const bodyEl = useTemplateRef('bodyEl');
const closeBtn = useTemplateRef('closeBtn');
const fields = useTemplateRef('fields');
const description = useTemplateRef('description');
const menu = useTemplateRef('menu');

const {
  offline,
  ticket: shown,
  isNotFound,
  error,
  root,
  docs,
  spec,
  documents,
  writes,
  copyCode,
  copyLink,
  copyPath,
} = useTicketPanel(props, () => emit('close'), {
  closeBtn,
  bodyEl,
});
const shownCode = computed(() => shown.value?.code ?? '');
const documentOpen = computed(() => documents.doc.value !== null);
const stack = useDrawerStack({ code: shownCode, open: documentOpen });
useCoverFocus(stack.cover, () => drawer.value?.$el);

useFocusTrap(
  () => drawer.value?.$el,
  () => !isAnyOpen.value,
);
useDrawerShortcuts({
  ticket: shown,
  docs,
  documents,
  cover: stack.cover,
  fields,
  description,
  menu,
  copyLink,
  copyPath,
});
</script>

<template>
  <DrawerPanel
    ref="drawer"
    tag="aside"
    class="dk-drawer"
    :class="{ 'dk-stack-moving': stack.moving.value }"
    role="dialog"
    aria-modal="true"
    :aria-label="`Ticket ${code}`"
    :style="stack.style.value"
    :panel="stack.ticket"
    label="Resize the ticket panel"
    :margin="stack.beside.value ? null : stack.margin"
    :handles="!stack.cover.value"
  >
    <div class="dk-ticket-view" :inert="stack.cover.value">
      <div class="grabber"></div>
      <div class="drawer-head">
        <TypeGlyph v-if="shown" :type="shown.type" />
        <span class="dk-dcode">
          {{ code }}
          <CopyButton
            v-if="shown"
            size="x-small"
            class="dk-code-copy"
            title="Copy code"
            aria-label="Copy the ticket code"
            :copy="copyCode"
          />
        </span>
        <Button
          v-if="spec"
          icon
          :aria-pressed="documents.isOpen(spec.path)"
          aria-label="Read the spec"
          title="Read the spec (R)"
          aria-keyshortcuts="R"
          @click="documents.toggle(spec.path)"
        >
          <IconNotebookPen />
        </Button>
        <TicketMenu v-if="shown" ref="menu" :ticket="shown" :writes="writes" />
        <Button ref="closeBtn" icon aria-label="Close ticket" @click="emit('close')">
          <IconX />
        </Button>
      </div>

      <OutlineRail v-if="shown && !offline" :scroller="bodyEl" />
      <div ref="bodyEl" class="drawer-body" :class="{ 'dk-body-offline': offline }">
        <TicketOffline v-if="offline" />
        <div v-else-if="isNotFound" class="empty">
          <div class="glyph"><IconSearch /></div>
          <p class="t">No ticket {{ code }}</p>
          <p>No ticket has this code. It may never have existed.</p>
          <div class="actions"><Button variant="outline" size="small" to="/board">Back to the board</Button></div>
        </div>
        <div v-else-if="error" class="callout error" role="alert">
          <span class="callout-title">{{ error.message }}</span>
          <span v-if="error.hint" class="callout-body">{{ error.hint }}</span>
        </div>
        <SkeletonLines v-else-if="!shown" class="dk-loading" aria-busy="true" title />
        <template v-else>
          <TicketTitle :ticket="shown" :writes="writes" />
          <TicketMeta ref="fields" :ticket="shown" :writes="writes" />
          <BodyEditor ref="description" :ticket="shown" :writes="writes" :root="root" :scroller="bodyEl" />
          <div v-if="shown.links?.length || canWrite" class="kd-sec">
            <TicketLinks :links="shown.links || []" :code="shown.code" :writes="writes" />
          </div>
          <div v-if="docs.length || canWrite" class="kd-sec">
            <h5>
              Documents <em>{{ docs.length }}</em>
              <Button
                v-if="canWrite"
                size="x-small"
                class="section-add"
                aria-label="Add document"
                @click="openDocument(shown, writes)"
              >
                <IconPlus /> Add
              </Button>
            </h5>
            <div v-if="docs.length" class="dk-docs">
              <DocSection v-for="(d, i) in docs" :key="d.path" :doc="d" :number="i + 1" />
            </div>
            <SectionEmpty v-else>No spec yet.</SectionEmpty>
          </div>
          <div class="kd-sec">
            <h5>
              Comments <em>{{ shown.comments?.length || 0 }}</em>
            </h5>
            <TicketComments :code="shown.code" :comments="shown.comments || []" :root="root" />
            <CliHint>Comments are added from the CLI or by an agent for now.</CliHint>
          </div>
        </template>
      </div>
    </div>
    <Transition
      enter-active-class="dk-document-opening"
      leave-active-class="dk-document-closing"
      :css="stack.isAnimating.value"
      :duration="{ enter: 280, leave: 180 }"
    >
      <DocumentDrawer
        v-if="documents.doc.value"
        :doc="documents.doc.value"
        :code="code"
        :root="root"
        :panel="stack.document"
        :margin="stack.margin"
        :cover="stack.cover.value"
        :final-width="stack.finalWidth.value"
        :focus-on-open="documents.isOpenedByReader.value"
      />
    </Transition>
  </DrawerPanel>
</template>

<style scoped>
/* ---------- Ticket drawer ---------- */
/* The ticket drawer is placed in from the window's right edge by the reading margin and, while one is open beside it, the
   document drawer. Its margin fill is drawn right of both. */
.dk-drawer.dock-panel {
  position: absolute;
  top: 0;
  right: calc(var(--dk-drawer-margin) + var(--dk-document-w));
  bottom: 0;
  width: min(var(--dk-drawer-w), calc(100% - var(--dk-drawer-margin) - var(--dk-document-w)));
  z-index: 3;
  box-shadow: var(--shadow-panel);
}
/* The ticket's own content, which turns inert while a document covers it. It draws no box of its own. */
.dk-ticket-view {
  display: contents;
}
/* The reading margin is part of the drawer, so a click on it does nothing. At zero width nothing is drawn. */
.dk-drawer.dock-panel::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: calc(100% + var(--dk-document-w));
  width: var(--dk-drawer-margin);
  background: var(--surface);
  box-shadow: inset 1px 0 var(--border);
}
/* While a document opens or closes beside the ticket, the three widths glide together, and the document drawer
   inside this one follows them. */
.dk-drawer.dk-stack-moving {
  transition:
    --dk-drawer-w var(--dk-stack-duration) var(--dk-stack-easing),
    --dk-document-w var(--dk-stack-duration) var(--dk-stack-easing),
    --dk-drawer-margin var(--dk-stack-duration) var(--dk-stack-easing);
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
/* The code takes the spare width, so its copy button stays beside it and the other buttons stay right */
.dk-dcode {
  display: flex;
  align-items: center;
  gap: 2px;
  font-size: var(--fs-md);
  font-weight: 600;
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
  flex: 1;
}
/* The code's own icon matches the code's text size */
.dk-code-copy :deep(svg) {
  width: 14px;
  height: 14px;
}
.dk-drawer .drawer-body {
  --dk-body-padding-top: 16px;
  padding: var(--dk-body-padding-top) 22px 28px;
}
.dk-drawer .drawer-body.dk-body-offline {
  display: flex;
  flex-direction: column;
}
.dk-drawer :deep(.kd-title) {
  font-size: var(--fs-title);
  margin: 0 0 16px;
}
/* A section heading reads from the left: the title, its count, then the section's Add button. The deep selectors
   reach the Links heading, which TicketLinks renders, and headings in rendered documents inside a section. */
.dk-drawer .kd-sec h5,
.dk-drawer .kd-sec :deep(h5) {
  justify-content: flex-start;
}
.dk-drawer .kd-sec h5 em,
.dk-drawer .kd-sec :deep(h5 em) {
  margin-left: 6px;
  margin-right: 8px;
}

.dk-loading {
  padding: 4px 0 6px;
}
/* The drawer reads as one document: its sections have no dividing lines. */
.dk-drawer .kd-sec {
  border: 0;
}

/* The document rows, two pixels apart */
.dk-docs {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.dk-outline + .drawer-body {
  padding-left: 34px;
}

@media (max-width: 760px) {
  /* The heading's Add button keeps a finger-sized hit area on a phone */
  .dk-drawer :deep(.section-add) {
    min-height: 28px;
  }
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
  .dk-drawer :deep(.dk-resize-handle),
  .dk-drawer.dock-panel::after {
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
    --dk-body-padding-top: 14px;
    padding: var(--dk-body-padding-top) 18px calc(24px + env(safe-area-inset-bottom));
  }
  .dk-drawer :deep(.kd-title) {
    font-size: var(--fs-title-sm);
  }
}
</style>
