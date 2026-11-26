<script setup>
import { computed, useTemplateRef } from 'vue';
import DrawerBody from '@/components/shells/DrawerBody.vue';
import DrawerHeader from '@/components/shells/DrawerHeader.vue';
import IconNotebookPen from '@/components/icons/IconNotebookPen.vue';
import IconSearch from '@/components/icons/IconSearch.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import DocumentDrawer from '@/components/document/DocumentDrawer.vue';
import DocSection from '@/components/document/DocSection.vue';
import Banner from '@/components/feedback/Banner.vue';
import Block from '@/components/containers/Block.vue';
import Button from '@/components/controls/Button.vue';
import CloseButton from '@/components/controls/CloseButton.vue';
import EmptyMessage from '@/components/feedback/EmptyMessage.vue';
import EmptyState from '@/components/feedback/EmptyState.vue';
import Flex from '@/components/containers/Flex.vue';
import PageBody from '@/components/containers/PageBody.vue';
import SheetGrabber from '@/components/containers/SheetGrabber.vue';
import DrawerPanel from '@/components/shells/DrawerPanel.vue';
import SkeletonLines from '@/components/feedback/SkeletonLines.vue';
import CliHint from './CliHint.vue';
import SectionHeader from './SectionHeader.vue';
import OutlineRail from '@/components/document/OutlineRail.vue';
import TicketBreadcrumbs from './TicketBreadcrumbs.vue';
import TicketMenu from './TicketMenu.vue';
import TicketMeta from './TicketMeta.vue';
import TicketTitle from './TicketTitle.vue';
import BodyEditor from '@/components/ticket/BodyEditor.vue';
import TicketOffline from '@/components/ticket/TicketOffline.vue';
import EpicTickets from '@/components/ticket/EpicTickets.vue';
import TicketLinks from '@/components/ticket/TicketLinks.vue';
import TicketComments from '@/components/ticket/TicketComments.vue';
import { useCoverFocus } from '@/composables/useCoverFocus.js';
import { useDrawerAdd } from '@/composables/useDrawerAdd.js';
import { useDrawerCollapse } from '@/composables/useDrawerCollapse.js';
import { useDrawerShortcuts } from '@/composables/useDrawerShortcuts.js';
import { useDrawerStack } from '@/composables/useDrawerStack.js';
import { useFocusTrap } from '@/composables/useFocusTrap.js';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useMeta } from '@/composables/useMeta.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useTicketBodyLayout } from '@/composables/useTicketBodyLayout.js';
import { useTicketPanel } from '@/composables/useTicketPanel.js';

// The ticket panel: it slides over the board's right side, or rises as a sheet on a phone. It
// shows one ticket in full. Closing is left to the board, which owns the route and the focus.
const props = defineProps({
  /** The code of the ticket to show. */
  code: { type: String, required: true },
});
/**
 * `close` is sent when the close button is pressed.
 *
 * @type {{
 *   (event: 'close'): void,
 * }}
 */
const emit = defineEmits(['close']);

const { isAnyOpen } = useOverlay();
const { canWrite } = useMeta();
const { addDocument } = useDrawerAdd();
const { isCollapsed, toggle } = useDrawerCollapse();

const drawer = useTemplateRef('drawer');
const body = useTemplateRef('body');
const bodyEl = computed(() => body.value?.scroller ?? null);
// The body leaves room at its left edge for the outline rail on every ticket, so the text starts at the same place
// whether or not the ticket has the headings for a rail. A phone keeps the narrow padding.
const isPhone = useMediaQuery('(max-width: 760px)');
const indent = computed(() => !isPhone.value);
const closeBtn = useTemplateRef('closeBtn');
const fields = useTemplateRef('fields');
const description = useTemplateRef('description');
const menu = useTemplateRef('menu');
const crumbs = useTemplateRef('crumbs');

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
const layout = useTicketBodyLayout({ width: stack.ticket.width, phone: isPhone });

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
  crumbs,
  copyLink,
  copyPath,
});
</script>

<template>
  <DrawerPanel
    ref="drawer"
    tag="aside"
    class="item-detail"
    :class="{ 'item-detail-moving': stack.moving.value }"
    role="dialog"
    aria-modal="true"
    data-drawer="ticket"
    :aria-label="`Ticket ${code}`"
    :style="stack.style.value"
    :panel="stack.ticket"
    handle-aria-label="Resize the ticket panel"
    :margin="stack.beside.value ? null : stack.margin"
    :border="isPhone ? 't' : 's'"
    :handles="!stack.cover.value && !isPhone"
  >
    <Block class="item-detail-view" data-ticket-view :inert="stack.cover.value">
      <SheetGrabber v-if="isPhone" />
      <DrawerHeader>
        <TicketBreadcrumbs v-if="shown" ref="crumbs" :ticket="shown" :writes="writes" :copy="copyCode" />
        <Block v-else tag="span" class="item-detail-code">{{ code }}</Block>
        <Button
          v-if="spec"
          icon
          :active="documents.isOpen(spec.path)"
          aria-label="Read the spec"
          title="Read the spec (R)"
          aria-keyshortcuts="R"
          @click="documents.toggle(spec.path)"
        >
          <IconNotebookPen />
        </Button>
        <TicketMenu v-if="shown" ref="menu" :ticket="shown" :writes="writes" />
        <CloseButton ref="closeBtn" aria-label="Close ticket" @click="emit('close')" />
      </DrawerHeader>

      <OutlineRail v-if="shown && !offline" :scroller="bodyEl" />
      <TicketOffline v-if="offline" />
      <DrawerBody v-else ref="body" :indent="indent">
        <EmptyState v-if="isNotFound" :icon="IconSearch" :title="`No ticket ${code}`">
          No ticket has this code. It may never have existed.
          <template #actions>
            <Button variant="solid" size="small" to="/board">Back to the board</Button>
          </template>
        </EmptyState>
        <Banner v-else-if="error" color="error" inset :title="error.message" :body="error.hint" />
        <SkeletonLines v-else-if="!shown" class="item-detail-loading" aria-busy="true" title />
        <template v-else>
          <PageBody :placement="layout.placement.value">
            <template #header>
              <TicketTitle :ticket="shown" :writes="writes" />
            </template>
            <template #aside>
              <TicketMeta
                ref="fields"
                :ticket="shown"
                :writes="writes"
                :columns="layout.columns.value"
                :variant="layout.placement.value === 'pane' ? 'plain' : 'solid'"
              />
            </template>
            <BodyEditor ref="description" :ticket="shown" :writes="writes" :root="root" :scroller="bodyEl" />
            <template #footer>
              <Block v-if="shown.links?.length || canWrite" tag="section" class="item-detail-section">
                <TicketLinks :items="shown.links || []" :code="shown.code" :writes="writes" />
              </Block>
              <Block v-if="shown.type === 'epic'" tag="section" class="item-detail-section">
                <EpicTickets :epic="shown" :writable="canWrite" />
              </Block>
              <Block v-if="docs.length || canWrite" tag="section" class="item-detail-section">
                <SectionHeader
                  title="Documents"
                  :count="docs.length"
                  :collapsed="isCollapsed('documents')"
                  controls="drawer-section-documents"
                  @toggle="toggle('documents')"
                >
                  <template #actions>
                    <Button
                      v-if="canWrite"
                      size="x-small"
                      aria-label="Add document"
                      @click="addDocument(shown, writes)"
                    >
                      <IconPlus /> Add
                    </Button>
                  </template>
                </SectionHeader>
                <Block v-show="!isCollapsed('documents')" id="drawer-section-documents" data-section="documents">
                  <Flex v-if="docs.length" direction="column" gap="x-small">
                    <DocSection v-for="(d, i) in docs" :key="d.path" :doc="d" :number="i + 1" />
                  </Flex>
                  <EmptyMessage v-else>No spec yet.</EmptyMessage>
                </Block>
              </Block>
              <Block tag="section" class="item-detail-section">
                <SectionHeader
                  title="Comments"
                  :count="shown.comments?.length || 0"
                  :collapsed="isCollapsed('comments')"
                  controls="drawer-section-comments"
                  @toggle="toggle('comments')"
                />
                <Block v-show="!isCollapsed('comments')" id="drawer-section-comments" data-section="comments">
                  <TicketComments :code="shown.code" :items="shown.comments || []" :root="root" />
                  <CliHint>Comments are added from the CLI or by an agent for now.</CliHint>
                </Block>
              </Block>
            </template>
          </PageBody>
        </template>
      </DrawerBody>
    </Block>
    <Transition name="document-drawer" :css="stack.isAnimating.value" :duration="{ enter: 280, leave: 180 }">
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
/* The ticket drawer is placed in from the window's right edge by the reading margin and, while one is open beside it, the
   document drawer. Its margin fill is drawn right of both. */
.item-detail {
  position: absolute;
  top: 0;
  right: calc(var(--drawer-margin) + var(--document-drawer-width));
  bottom: 0;
  width: min(var(--ticket-drawer-width), calc(100% - var(--drawer-margin) - var(--document-drawer-width)));
  z-index: 3;
  box-shadow: var(--shadow-panel);
}
/* The ticket's own content, which turns inert while a document covers it. It draws no box of its own. */
.item-detail-view {
  display: contents;
}
/* The reading margin is part of the drawer, so a click on it does nothing. At zero width nothing is drawn. */
.item-detail::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: calc(100% + var(--document-drawer-width));
  width: var(--drawer-margin);
  background: var(--surface);
  box-shadow: inset 1px 0 var(--border);
}
/* While a document opens or closes beside the ticket, the three widths glide together, and the document drawer
   inside this one follows them. */
.item-detail-moving {
  transition:
    --ticket-drawer-width var(--drawer-stack-duration) var(--drawer-stack-easing),
    --document-drawer-width var(--drawer-stack-duration) var(--drawer-stack-easing),
    --drawer-margin var(--drawer-stack-duration) var(--drawer-stack-easing);
}
.item-detail.fade-transition-entering {
  animation: item-detail-in var(--dur) var(--ease-out);
}
.item-detail.fade-transition-leaving {
  animation: item-detail-out 140ms var(--ease) forwards;
}
@keyframes item-detail-in {
  from {
    opacity: 0;
    transform: translateX(24px);
  }
}
@keyframes item-detail-out {
  to {
    opacity: 0;
    transform: translateX(24px);
  }
}

/* The code takes the spare width, so its copy button stays beside it and the other buttons stay right */
.item-detail-code {
  flex: 1;
  font-size: var(--fs-md);
  font-weight: 600;
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}
.item-detail-loading {
  padding: 4px 0 6px;
}
.item-detail-section {
  padding: 14px 0;
}

@media (max-width: 760px) {
  /* On a phone the ticket panel is a bottom sheet over a fixed scrim */
  .item-detail {
    position: fixed;
    top: auto;
    left: 0;
    right: 0;
    bottom: 0;
    width: auto;
    height: 88dvh;
    z-index: var(--z-sheet);
    border-radius: var(--radius-dialog) var(--radius-dialog) 0 0;
    box-shadow: 0 -12px 40px rgba(0, 0, 0, 0.18);
  }
  .item-detail.fade-transition-entering {
    animation-name: sheet-in;
  }
  .item-detail.fade-transition-leaving {
    animation-name: sheet-out;
  }
  .item-detail::after {
    display: none;
  }
}
</style>
