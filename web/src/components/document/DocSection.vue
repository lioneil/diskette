<script setup>
import Button from '@/components/controls/Button.vue';
import CopyButton from '@/components/controls/CopyButton.vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Kbd from '@/components/display/Kbd.vue';
import { useDocumentDrawer } from '@/composables/useDocumentDrawer.js';
import { useDocumentLabel } from '@/composables/useDocumentLabel.js';
import { useMediaQuery } from '@/composables/useMediaQuery.js';

/**
 * One document of a ticket, as a row: a toggle that reads it in the document drawer, pressed while it is the one
 * open, and a button that copies its path.
 */
const props = defineProps({
  /** The document. */
  doc: { type: /** @type {import('vue').PropType<import('@/api/tickets.js').DocFile>} */ (Object), required: true },
  /** Its place in the list, from 1; the first nine open with their number key. */
  number: { type: Number, required: true },
});

const { kind, fileName, icon, copyPath } = useDocumentLabel(() => props.doc);
const { isOpen, toggle } = useDocumentDrawer();
const isTouch = useMediaQuery('(hover: none)');
</script>

<template>
  <Flex align="center" gap="x-small" :class="['doc-section', { 'doc-section-selected': isOpen(doc.path) }]">
    <Button
      variant="bare"
      class="doc-section-toggle"
      :data-doc-path="doc.path"
      :active="isOpen(doc.path)"
      :aria-label="`Read the ${doc.kind}, ${fileName}`"
      :aria-keyshortcuts="number <= 9 ? String(number) : undefined"
      @click="toggle(doc.path)"
    >
      <Flex tag="span" align="center" gap="small">
        <component :is="icon" class="doc-section-icon" />
        <Block tag="span" class="doc-section-kind">{{ kind }}</Block>
        <Block tag="span" class="doc-section-file-name">{{ fileName }}</Block>
        <Kbd v-if="number <= 9 && !isTouch" class="doc-section-number" aria-hidden="true">{{ number }}</Kbd>
      </Flex>
    </Button>
    <CopyButton
      class="doc-section-copy"
      :aria-label="`Copy the path of ${fileName}`"
      title="Copy path"
      :copy="copyPath"
    />
  </Flex>
</template>

<style scoped>
/* A row reads as the file rows the accordion had: the kind icon, the kind, the file name, then the copy button. The
   open document's row is selected: accent-soft, with its icon and kind in the accent. */
.doc-section {
  margin: 0 -10px;
  padding-right: 8px;
  border-radius: var(--radius-sm);
  transition: background var(--dur-instant) var(--ease);
}
.doc-section:hover {
  background: var(--hover);
}
.doc-section.doc-section-selected {
  background: var(--accent-soft);
}
.doc-section-toggle {
  flex: 1;
  min-width: 0;
  padding: 11px 10px;
  border: 0;
  border-radius: var(--radius-sm);
  background: none;
  font: inherit;
  font-size: var(--fs-md);
  font-weight: 600;
  color: var(--text);
  text-align: left;
  cursor: pointer;
}
.doc-section-icon {
  flex-shrink: 0;
  color: var(--text-dim);
}
.doc-section-kind {
  flex-shrink: 0;
}
.doc-section-file-name {
  flex: 1;
  min-width: 0;
  font-weight: 400;
  font-size: var(--fs-xs);
  color: var(--text-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.doc-section-toggle[aria-pressed='true'],
.doc-section-toggle[aria-pressed='true'] .doc-section-icon {
  color: var(--accent);
}
.doc-section-toggle:focus-visible,
.doc-section .doc-section-copy:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: calc(var(--focus-width) * -1);
}
.doc-section .doc-section-copy {
  flex-shrink: 0;
  color: var(--text-dim);
}
/* A row's number key shows while the row is hovered or focused, and is left out on a touch screen */
.doc-section-number {
  flex-shrink: 0;
  opacity: 0;
  transition: opacity var(--dur-fast) var(--ease);
}
.doc-section:hover .doc-section-number,
.doc-section:focus-within .doc-section-number {
  opacity: 1;
}
</style>
