<script setup>
import { computed, reactive, useTemplateRef } from 'vue';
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
import CommentSorter from './CommentSorter.vue';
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
import { useCommentThreads } from '@/composables/useCommentThreads.js';
import { useCoverFocus } from '@/composables/useCoverFocus.js';
import { useDrawerAdd } from '@/composables/useDrawerAdd.js';
import { useDrawerCollapse } from '@/composables/useDrawerCollapse.js';
import { useDrawerShortcuts } from '@/composables/useDrawerShortcuts.js';
import { useDrawerStack } from '@/composables/useDrawerStack.js';
import { useFocusTrap } from '@/composables/useFocusTrap.js';
import { useItems } from '@/composables/useItems.js';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useMeta } from '@/composables/useMeta.js';
import { useOfflineFocus } from '@/composables/useOfflineFocus.js';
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
  commentWrites,
  copyCode,
  copyLink,
  copyPath,
} = useTicketPanel(props, () => emit('close'), {
  closeBtn,
  bodyEl,
});
const shownCode = computed(() => shown.value?.code ?? '');
// The order of the comments changes nothing for one thread, so the sorter shows from two.
const comments = computed(() => shown.value?.comments);
const { threads } = useCommentThreads(useItems(reactive({ items: comments, itemTitle: 'body', itemValue: 'id' })));
const documentOpen = computed(() => documents.doc.value !== null);
const stack = useDrawerStack({ code: shownCode, open: documentOpen });
useCoverFocus(stack.cover, () => drawer.value?.$el);
const layout = useTicketBodyLayout({ width: stack.ticket.width, phone: isPhone });

useFocusTrap(
  () => drawer.value?.$el,
  () => !isAnyOpen.value,
);
useOfflineFocus(offline, bodyEl);
useDrawerShortcuts({
  offline,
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
    :aria-label="`Ticket ${code}`"
    :border="isPhone ? 't' : 's'"
    :class="{ 'item-detail-moving': stack.moving.value }"
    :handles="!stack.cover.value && !isPhone"
    :margin="stack.beside.value ? null : stack.margin"
    :panel="stack.ticket"
    :style="stack.style.value"
    aria-modal="true"
    class="item-detail"
    data-drawer="ticket"
    handle-aria-label="Resize the ticket panel"
    role="dialog"
    tag="aside"
  >
    <Block :inert="stack.cover.value" class="item-detail-view" data-ticket-view>
      <SheetGrabber v-if="isPhone" />
      <DrawerHeader>
        <TicketBreadcrumbs v-if="shown" ref="crumbs" :copy="copyCode" :ticket="shown" :writes="writes" />
        <Block v-else class="item-detail-code" tag="span">{{ code }}</Block>
        <Button
          v-if="spec"
          :active="documents.isOpen(spec.path)"
          aria-keyshortcuts="R"
          aria-label="Read the spec"
          icon
          title="Read the spec (R)"
          @click="documents.toggle(spec.path)"
        >
          <IconNotebookPen />
        </Button>
        <TicketMenu v-if="shown" ref="menu" :ticket="shown" :writes="writes" />
        <CloseButton ref="closeBtn" aria-label="Close ticket" @click="emit('close')" />
      </DrawerHeader>

      <OutlineRail v-if="shown && !offline" :scroller="bodyEl" />
      <TicketOffline v-if="offline" />
      <!-- Hidden and kept while offline, so the text in an open editor comes back with the server. -->
      <DrawerBody v-show="!offline" ref="body" :indent="indent">
        <EmptyState v-if="isNotFound" :icon="IconSearch" :title="`No ticket ${code}`">
          No ticket has this code. It may never have existed.
          <template #actions>
            <Button size="small" to="/board" variant="solid">Back to the board</Button>
          </template>
        </EmptyState>
        <Banner v-else-if="error" :body="error.hint" :title="error.message" color="error" inset />
        <SkeletonLines v-else-if="!shown" aria-busy="true" class="item-detail-loading" title />
        <template v-else>
          <PageBody :placement="layout.placement.value">
            <template #header>
              <TicketTitle :ticket="shown" :writes="writes" />
            </template>
            <template #aside>
              <TicketMeta
                ref="fields"
                :columns="layout.columns.value"
                :ticket="shown"
                :variant="layout.placement.value === 'pane' ? 'plain' : 'solid'"
                :writes="writes"
              />
            </template>
            <BodyEditor ref="description" :root="root" :scroller="bodyEl" :ticket="shown" :writes="writes" />
            <template #footer>
              <Block v-if="shown.links?.length || canWrite" class="item-detail-section" tag="section">
                <TicketLinks :code="shown.code" :items="shown.links || []" :writes="writes" />
              </Block>
              <Block v-if="shown.type === 'epic'" class="item-detail-section" tag="section">
                <EpicTickets :epic="shown" :writable="canWrite" />
              </Block>
              <Block v-if="docs.length || canWrite" class="item-detail-section" tag="section">
                <SectionHeader
                  :collapsed="isCollapsed('documents')"
                  :count="docs.length"
                  controls="drawer-section-documents"
                  title="Documents"
                  @toggle="toggle('documents')"
                >
                  <template #actions>
                    <Button
                      v-if="canWrite"
                      aria-label="Add document"
                      size="x-small"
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
              <Block class="item-detail-section" tag="section">
                <SectionHeader
                  :collapsed="isCollapsed('comments')"
                  :count="shown.comments?.length || 0"
                  controls="drawer-section-comments"
                  title="Comments"
                  @toggle="toggle('comments')"
                >
                  <template #actions>
                    <CommentSorter v-if="threads.length > 1" />
                  </template>
                </SectionHeader>
                <Block v-show="!isCollapsed('comments')" id="drawer-section-comments" data-section="comments">
                  <TicketComments
                    :code="shown.code"
                    :items="shown.comments || []"
                    :root="root"
                    :writes="commentWrites"
                  />
                </Block>
              </Block>
            </template>
          </PageBody>
        </template>
      </DrawerBody>
    </Block>
    <Transition :css="stack.isAnimating.value" :duration="{ enter: 280, leave: 180 }" name="document-drawer">
      <DocumentDrawer
        v-if="documents.doc.value"
        :code="code"
        :cover="stack.cover.value"
        :doc="documents.doc.value"
        :final-width="stack.finalWidth.value"
        :focus-on-open="documents.isOpenedByReader.value"
        :margin="stack.margin"
        :panel="stack.document"
        :root="root"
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
