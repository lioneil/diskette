<script setup>
import { useId, useTemplateRef } from 'vue';
import Button from '@/components/controls/Button.vue';
import CopyButton from '@/components/controls/CopyButton.vue';
import SkeletonLines from '@/components/controls/SkeletonLines.vue';
import IconArrowLeft from '@/components/icons/IconArrowLeft.vue';
import IconExternalLink from '@/components/icons/IconExternalLink.vue';
import IconInfo from '@/components/icons/IconInfo.vue';
import IconX from '@/components/icons/IconX.vue';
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
 *
 * @typedef {Object} Props
 * @property {{ kind: string, path: string }} doc - The document shown.
 * @property {string} code - The ticket's code, which the back button names.
 * @property {string} root - The tickets root its links resolve against.
 * @property {import('@/composables/useDrawerStack.js').StackPanel} panel - The drawer's own width.
 * @property {import('@/composables/useDrawerStack.js').StackPanel} margin - The reading margin to its right.
 * @property {boolean} cover - Whether it covers the ticket drawer, in a narrow window or on a phone.
 * @property {number} finalWidth - The width its content keeps while the drawer opens or closes beside the ticket.
 * @property {boolean} focusOnOpen - Whether the heading takes the focus when the drawer mounts.
 */

/** @type {Props} */
const props = defineProps({
  doc: { type: Object, required: true },
  code: { type: String, required: true },
  root: { type: String, default: '' },
  panel: { type: Object, required: true },
  margin: { type: Object, required: true },
  cover: { type: Boolean, default: false },
  finalWidth: { type: Number, default: 0 },
  focusOnOpen: { type: Boolean, default: false },
});

const id = useId();
const body = useTemplateRef('body');
const title = useTemplateRef('title');
const { kind, fileName, icon, fileUrl, copyPath } = useDocumentLabel(() => props.doc);
// Read once on purpose: only a fresh mount takes the focus, and a swap to another document keeps it on the row.
const { text, failure, isLoading } = useDocumentFile(() => props.doc, { body, title, focus: props.focusOnOpen });
const { close } = useDocumentDrawer();
</script>

<template>
  <DrawerPanel
    tag="section"
    class="dk-document-drawer"
    :class="{ cover }"
    role="region"
    :aria-labelledby="id"
    :style="{ '--dk-document-final': `${finalWidth}px` }"
    :panel="panel"
    label="Resize the document panel"
    :margin="margin"
    :handles="!cover"
  >
    <div class="dk-document-clip">
      <div class="grabber"></div>
      <div class="drawer-head dk-document-head">
        <Button
          v-if="cover"
          icon-only
          class="dk-document-back"
          :aria-label="`Back to ${code}`"
          :title="`Back to ${code}`"
          @click="close({ returnFocus: true })"
        >
          <IconArrowLeft />
        </Button>
        <component :is="icon" class="dk-document-kind" />
        <h2 :id="id" ref="title" class="dk-document-title" tabindex="-1">
          <span class="kind">{{ kind }}</span
          ><span class="file-name">{{ fileName }}</span>
        </h2>
        <CopyButton class="sm" title="Copy file path" :aria-label="`Copy the path of ${fileName}`" :copy="copyPath" />
        <Button
          icon-only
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
          icon-only
          class="dk-document-close"
          :aria-label="`Close the ${doc.kind}`"
          title="Close (Esc)"
          @click="close({ returnFocus: true })"
        >
          <IconX />
        </Button>
      </div>
      <OutlineRail :scroller="body" />
      <div ref="body" class="drawer-body dk-document-body">
        <Transition name="dk-document-swap" mode="out-in">
          <div :key="doc.path">
            <SkeletonLines v-if="isLoading" aria-label="Loading the document" title />
            <p v-else-if="failure" class="info-note warning" role="alert">
              <IconInfo /><span>{{ failure.message }} {{ failure.hint }}</span>
            </p>
            <template v-else-if="text !== null">
              <article v-if="text.trim()" class="dk-reading" :data-kind="doc.kind">
                <Markdown :source="text" :path="doc.path" :root="root" />
              </article>
              <MarkdownWindow v-else>This file is empty.</MarkdownWindow>
            </template>
          </div>
        </Transition>
      </div>
    </div>
  </DrawerPanel>
</template>

<style scoped>
/* The document drawer: right of the ticket drawer it is part of, as wide as the stack's document width, with the
   same surface and header height. Covering the ticket, it takes the ticket drawer's own box. */
.dk-document-drawer.dock-panel {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 100%;
  width: var(--dk-document-w);
  z-index: 1;
}
.dk-document-drawer.cover.dock-panel {
  left: 0;
  right: 0;
  width: auto;
  z-index: 4;
  box-shadow: var(--shadow-panel);
}
/* Covering the ticket, and on a phone: revealed from the right edge over the ticket, and hidden back towards it */
.dk-document-drawer.cover.dk-document-opening {
  animation: dk-document-reveal 280ms var(--ease-out);
}
.dk-document-drawer.cover.dk-document-closing {
  animation: dk-document-hide 180ms var(--ease) forwards;
}
@keyframes dk-document-reveal {
  from {
    clip-path: inset(-24px -24px -24px 100%);
  }
  to {
    clip-path: inset(-24px -24px -24px 0);
  }
}
@keyframes dk-document-hide {
  from {
    clip-path: inset(-24px -24px -24px 0);
  }
  to {
    clip-path: inset(-24px -24px -24px 100%);
  }
}
/* Covering the ticket, the header starts with a back button in place of the close button at its end */
.dk-document-back {
  margin-left: -8px;
}
.dk-document-clip {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.dk-document-drawer .grabber {
  display: none;
}
.dk-document-drawer .dk-document-head {
  min-height: 55px;
  flex-shrink: 0;
  gap: 6px;
  padding: 0 10px 0 18px;
}
.dk-document-kind {
  flex-shrink: 0;
  color: var(--text-dim);
}
.dk-document-title {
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
.dk-document-title .file-name {
  min-width: 0;
  font-size: var(--fs-xs);
  font-weight: 400;
  color: var(--text-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dk-document-title:focus {
  outline: none;
}
.dk-document-title:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: var(--focus-offset);
  border-radius: var(--radius-xs);
}

/* The reading surface: the board's body size, about 70 characters to the line, scrolling on its own */
.dk-document-drawer .dk-document-body {
  flex: 1;
  overflow-y: auto;
  padding: 30px clamp(22px, 6%, 40px) 56px;
  scrollbar-gutter: stable;
}
.dk-document-drawer .dk-outline + .dk-document-body {
  padding-left: max(34px, clamp(22px, 6%, 40px));
}
.dk-reading {
  max-width: 66ch;
  margin: 0 auto;
}
.dk-reading :deep(.dk-md) {
  font-size: var(--fs-base);
  line-height: 1.7;
}
.dk-reading :deep(.dk-md h1) {
  font-size: var(--fs-title-lg);
  line-height: 1.2;
  color: var(--heading);
  margin: 0 0 12px;
}
.dk-reading :deep(.dk-md h2) {
  font-size: 21px;
  line-height: 1.25;
  color: var(--heading);
  margin: 36px 0 8px;
}
.dk-reading :deep(.dk-md h3) {
  font-size: var(--fs-title-sm);
  line-height: 1.3;
  color: var(--heading);
  margin: 26px 0 6px;
}
.dk-reading :deep(.dk-md :is(h1, h2, h3)) {
  scroll-margin-top: 16px;
}
.dk-reading :deep(.dk-md :is(p, ul, ol, pre, table)) {
  margin: 0 0 14px;
}
.dk-reading :deep(.dk-md :is(ul, ol)) {
  padding-left: 22px;
}
.dk-reading :deep(.dk-md li + li) {
  margin-top: 6px;
}
.dk-reading :deep(.dk-md pre) {
  font-size: 13px;
  line-height: 1.55;
  padding: 12px 14px;
}
.dk-reading :deep(.dk-md table) {
  font-size: var(--fs-md);
  line-height: 1.5;
}
.dk-reading :deep(.dk-md :is(th, td)) {
  padding: 6px 10px;
  vertical-align: top;
}

/* Opening or closing beside the ticket: the widths glide in the ticket drawer while this one lays out its content at
   its final width against its right edge, so nothing reflows, and hides its handles. The header, then the body, fade
   in once the drawer is in place; closing fades them out at once. */
.dk-document-drawer:is(.dk-document-opening, .dk-document-closing) {
  overflow: hidden;
}
.dk-document-drawer:not(.cover):is(.dk-document-opening, .dk-document-closing) .dk-document-clip {
  left: auto;
  width: var(--dk-document-final);
}
.dk-document-drawer:is(.dk-document-opening, .dk-document-closing) :deep(.dk-resize-handle) {
  display: none;
}
.dk-document-head,
.dk-document-body,
.dk-document-clip .dk-outline {
  transition: opacity 200ms var(--ease-out);
}
.dk-document-body,
.dk-document-clip .dk-outline {
  transition-delay: 70ms;
}
.dk-document-opening :is(.dk-document-head, .dk-document-body, .dk-outline) {
  opacity: 0;
  transition: none;
}
.dk-document-closing :is(.dk-document-head, .dk-document-body, .dk-outline) {
  opacity: 0;
  transition: opacity 80ms var(--ease);
}
/* Another document: only the content fades out and back in */
.dk-document-swap-enter-active,
.dk-document-swap-leave-active {
  transition: opacity 90ms var(--ease);
}
.dk-document-swap-enter-from,
.dk-document-swap-leave-to {
  opacity: 0;
}
@media (max-width: 760px) {
  /* On a phone the document is a sheet over the ticket's sheet, in the same place and with the same corners */
  .dk-document-drawer.cover.dock-panel {
    border-left: 0;
    border-radius: inherit;
    box-shadow: none;
  }
  .dk-document-clip {
    border-radius: inherit;
  }
  .dk-document-drawer .grabber {
    display: block;
    width: 36px;
    height: 4px;
    border-radius: 4px;
    background: var(--border-strong);
    margin: 8px auto 0;
    flex-shrink: 0;
  }
  .dk-document-drawer .dk-document-head {
    min-height: 46px;
  }
  .dk-document-drawer .dk-document-body {
    padding: 18px 18px calc(28px + env(safe-area-inset-bottom));
  }
  .dk-reading :deep(.dk-md h1) {
    font-size: var(--fs-title);
  }
}
</style>
