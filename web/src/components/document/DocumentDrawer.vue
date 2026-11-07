<script setup>
import { computed, useId, useTemplateRef } from 'vue';
import Button from '@/components/controls/Button.vue';
import CopyButton from '@/components/controls/CopyButton.vue';
import SkeletonLines from '@/components/feedback/SkeletonLines.vue';
import IconArrowLeft from '@/components/icons/IconArrowLeft.vue';
import IconExternalLink from '@/components/icons/IconExternalLink.vue';
import InfoNote from '@/components/feedback/InfoNote.vue';
import IconX from '@/components/icons/IconX.vue';
import DrawerBody from '@/components/shells/DrawerBody.vue';
import DrawerHeader from '@/components/shells/DrawerHeader.vue';
import DrawerPanel from '@/components/shells/DrawerPanel.vue';
import Markdown from './Markdown.vue';
import MarkdownWindow from './MarkdownWindow.vue';
import OutlineRail from './OutlineRail.vue';
import { useDocumentDrawer } from '@/composables/useDocumentDrawer.js';
import { useDocumentFile } from '@/composables/useDocumentFile.js';
import { useDocumentLabel } from '@/composables/useDocumentLabel.js';

/**
 * The document drawer: one of the ticket's documents, rendered at a reading width beside the ticket drawer, or over
 * it in a narrow window. Its header names the document and copies its path, opens the file and closes the drawer;
 * its body scrolls on its own under an outline of the document's headings.
 */
const props = defineProps({
  /** The document shown. */
  doc: { type: /** @type {import('vue').PropType<import('@/api/tickets.js').DocFile>} */ (Object), required: true },
  /** The ticket's code, which the back button names. */
  code: { type: String, required: true },
  /** The tickets root its links resolve against. */
  root: { type: String, default: '' },
  /** The drawer's own width. */
  panel: { type: Object, required: true },
  /** The reading margin to its right. */
  margin: { type: Object, required: true },
  /** Whether it covers the ticket drawer, in a narrow window or on a phone. */
  cover: { type: Boolean, default: false },
  /** The width its content keeps while the drawer opens or closes beside the ticket. */
  finalWidth: { type: Number, default: 0 },
  /** Whether the heading takes the focus when the drawer mounts. */
  focusOnOpen: { type: Boolean, default: false },
});

const id = useId();
const bodyBox = useTemplateRef('bodyBox');
const body = computed(() => bodyBox.value?.scroller ?? null);
const outline = useTemplateRef('outline');
const title = useTemplateRef('title');
const { kind, fileName, icon, fileUrl, copyPath } = useDocumentLabel(() => props.doc);
// Read once on purpose: only a fresh mount takes the focus, and a swap to another document keeps it on the row.
const { text, failure, isLoading } = useDocumentFile(() => props.doc, { body, title, focus: props.focusOnOpen });
const { close } = useDocumentDrawer();
</script>

<template>
  <DrawerPanel
    tag="section"
    class="document-drawer"
    :class="{ cover }"
    role="region"
    :aria-labelledby="id"
    :style="{ '--document-drawer-final-width': `${finalWidth}px` }"
    :panel="panel"
    label="Resize the document panel"
    :margin="margin"
    :handles="!cover"
  >
    <div class="document-drawer-clip">
      <div class="grabber"></div>
      <DrawerHeader class="document-drawer-header">
        <Button
          v-if="cover"
          icon
          class="document-drawer-back"
          :aria-label="`Back to ${code}`"
          :title="`Back to ${code}`"
          @click="close({ returnFocus: true })"
        >
          <IconArrowLeft />
        </Button>
        <component :is="icon" class="document-drawer-kind" />
        <h2 :id="id" ref="title" class="document-drawer-title" tabindex="-1">
          <span class="kind">{{ kind }}</span
          ><span class="file-name">{{ fileName }}</span>
        </h2>
        <CopyButton class="sm" title="Copy file path" :aria-label="`Copy the path of ${fileName}`" :copy="copyPath" />
        <Button
          icon
          :href="fileUrl"
          target="_blank"
          rel="noopener"
          :aria-label="`Open ${fileName} in a new tab`"
          title="Open file"
        >
          <IconExternalLink />
        </Button>
        <Button
          v-if="!cover"
          icon
          class="document-drawer-close"
          :aria-label="`Close the ${doc.kind}`"
          title="Close (Esc)"
          @click="close({ returnFocus: true })"
        >
          <IconX />
        </Button>
      </DrawerHeader>
      <OutlineRail ref="outline" :scroller="body" />
      <DrawerBody ref="bodyBox" reading :indent="!!outline?.shown" class="document-drawer-body">
        <Transition name="document-drawer-swap" mode="out-in">
          <div :key="doc.path">
            <SkeletonLines v-if="isLoading" aria-label="Loading the document" title />
            <InfoNote v-else-if="failure" variant="warning" role="alert"
              >{{ failure.message }} {{ failure.hint }}</InfoNote
            >
            <template v-else-if="text !== null">
              <article v-if="text.trim()" class="document-drawer-reading" :data-kind="doc.kind">
                <Markdown :source="text" :path="doc.path" :root="root" />
              </article>
              <MarkdownWindow v-else>This file is empty.</MarkdownWindow>
            </template>
          </div>
        </Transition>
      </DrawerBody>
    </div>
  </DrawerPanel>
</template>

<style scoped>
/* The document drawer: right of the ticket drawer it is part of, as wide as the stack's document width, with the
   same surface and header height. Covering the ticket, it takes the ticket drawer's own box. */
.document-drawer.drawer-panel {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 100%;
  width: var(--document-drawer-width);
  z-index: 1;
}
.document-drawer.cover.drawer-panel {
  left: 0;
  right: 0;
  width: auto;
  z-index: 4;
  box-shadow: var(--shadow-panel);
}
/* Covering the ticket, and on a phone: revealed from the right edge over the ticket, and hidden back towards it */
.document-drawer.cover.document-drawer-enter-active {
  animation: document-drawer-reveal 280ms var(--ease-out);
}
.document-drawer.cover.document-drawer-leave-active {
  animation: document-drawer-hide 180ms var(--ease) forwards;
}
@keyframes document-drawer-reveal {
  from {
    clip-path: inset(-24px -24px -24px 100%);
  }
  to {
    clip-path: inset(-24px -24px -24px 0);
  }
}
@keyframes document-drawer-hide {
  from {
    clip-path: inset(-24px -24px -24px 0);
  }
  to {
    clip-path: inset(-24px -24px -24px 100%);
  }
}
/* Covering the ticket, the header starts with a back button in place of the close button at its end */
.document-drawer-back {
  margin-left: -8px;
}
.document-drawer-clip {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.document-drawer .grabber {
  display: none;
}
.document-drawer-kind {
  flex-shrink: 0;
  font-size: 18px;
  color: var(--text-dim);
}
.document-drawer-title {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: baseline;
  gap: 9px;
  margin: 0 4px 0 3px;
  font-family: var(--font-sans);
  font-size: var(--fs-md);
  font-weight: 600;
  line-height: 1.3;
  color: var(--text);
}
.document-drawer-title .file-name {
  min-width: 0;
  font-size: var(--fs-xs);
  font-weight: 400;
  color: var(--text-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.document-drawer-title:focus {
  outline: none;
}
.document-drawer-title:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: var(--focus-offset);
  border-radius: var(--radius-xs);
}

.document-drawer-reading {
  max-width: 66ch;
  margin: 0 auto;
}
.document-drawer-reading :deep(.markdown) {
  font-size: var(--fs-base);
  line-height: 1.7;
}
.document-drawer-reading :deep(.markdown h1) {
  font-size: var(--fs-title-lg);
  line-height: 1.2;
  color: var(--heading);
  margin: 0 0 12px;
}
.document-drawer-reading :deep(.markdown h2) {
  font-size: 21px;
  line-height: 1.25;
  color: var(--heading);
  margin: 36px 0 8px;
}
.document-drawer-reading :deep(.markdown h3) {
  font-size: var(--fs-title-sm);
  line-height: 1.3;
  color: var(--heading);
  margin: 26px 0 6px;
}
.document-drawer-reading :deep(.markdown :is(h1, h2, h3)) {
  scroll-margin-top: 16px;
}
.document-drawer-reading :deep(.markdown :is(p, ul, ol, pre, table)) {
  margin: 0 0 14px;
}
.document-drawer-reading :deep(.markdown :is(ul, ol)) {
  padding-left: 22px;
}
.document-drawer-reading :deep(.markdown li + li) {
  margin-top: 6px;
}
.document-drawer-reading :deep(.markdown pre) {
  font-size: 13px;
  line-height: 1.55;
  padding: 12px 14px;
}
.document-drawer-reading :deep(.markdown table) {
  font-size: var(--fs-md);
  line-height: 1.5;
}
.document-drawer-reading :deep(.markdown :is(th, td)) {
  padding: 6px 10px;
  vertical-align: top;
}

/* Opening or closing beside the ticket: the widths glide in the ticket drawer while this one lays out its content at
   its final width against its right edge, so nothing reflows, and hides its handles. The header, then the body, fade
   in once the drawer is in place; closing fades them out at once. */
.document-drawer:is(.document-drawer-enter-active, .document-drawer-leave-active) {
  overflow: hidden;
}
.document-drawer:not(.cover):is(.document-drawer-enter-active, .document-drawer-leave-active) .document-drawer-clip {
  left: auto;
  width: var(--document-drawer-final-width);
}
.document-drawer:is(.document-drawer-enter-active, .document-drawer-leave-active) :deep(.resize-handle) {
  display: none;
}
.document-drawer-header,
.document-drawer-body,
.document-drawer-clip .outline-rail {
  transition: opacity 200ms var(--ease-out);
}
.document-drawer-body,
.document-drawer-clip .outline-rail {
  transition-delay: 70ms;
}
.document-drawer-enter-active :is(.document-drawer-header, .document-drawer-body, .outline-rail) {
  opacity: 0;
  transition: none;
}
.document-drawer-leave-active :is(.document-drawer-header, .document-drawer-body, .outline-rail) {
  opacity: 0;
  transition: opacity 80ms var(--ease);
}
/* Another document: only the content fades out and back in */
.document-drawer-swap-enter-active,
.document-drawer-swap-leave-active {
  transition: opacity 90ms var(--ease);
}
.document-drawer-swap-enter-from,
.document-drawer-swap-leave-to {
  opacity: 0;
}
@media (max-width: 760px) {
  /* On a phone the document is a sheet over the ticket's sheet, in the same place and with the same corners */
  .document-drawer.cover.drawer-panel {
    border-left: 0;
    border-radius: inherit;
    box-shadow: none;
  }
  .document-drawer-clip {
    border-radius: inherit;
  }
  .document-drawer .grabber {
    display: block;
    width: 36px;
    height: 4px;
    border-radius: 4px;
    background: var(--border-strong);
    margin: 8px auto 0;
    flex-shrink: 0;
  }
  .document-drawer-reading :deep(.markdown h1) {
    font-size: var(--fs-title);
  }
}
</style>
