<script setup>
import Button from '@/components/controls/Button.vue';
import CopyButton from '@/components/controls/CopyButton.vue';
import { useDocumentDrawer } from '@/composables/useDocumentDrawer.js';
import { useDocumentLabel } from '@/composables/useDocumentLabel.js';

/**
 * One document of a ticket, as a row: a toggle that reads it in the document drawer, pressed while it is the one
 * open, and a button that copies its path.
 *
 * @typedef {Object} Props
 * @property {{ kind: string, path: string }} doc - The document.
 */

/** @type {Props} */
const props = defineProps({
  doc: { type: Object, required: true },
});

const { kind, fileName, icon, copyPath } = useDocumentLabel(() => props.doc);
const { isOpen, toggle } = useDocumentDrawer();
</script>

<template>
  <div class="dk-document-row" :class="{ selected: isOpen(doc.path) }">
    <Button
      variant="bare"
      class="dk-document-toggle"
      :data-doc-path="doc.path"
      :aria-pressed="isOpen(doc.path)"
      :aria-label="`Read the ${doc.kind}, ${fileName}`"
      @click="toggle(doc.path)"
    >
      <component :is="icon" /><span class="kind">{{ kind }}</span
      ><span class="file-name">{{ fileName }}</span>
    </Button>
    <CopyButton
      class="xs dk-document-copy"
      :aria-label="`Copy the path of ${fileName}`"
      title="Copy path"
      :copy="copyPath"
    />
  </div>
</template>

<style scoped>
/* A row reads as the file rows the accordion had: the kind icon, the kind, the file name, then the copy button. The
   open document's row is selected: accent-soft, with its icon and kind in the accent. */
.dk-document-row {
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 0 -10px;
  padding-right: 8px;
  border-radius: var(--radius-sm);
  transition: background var(--dur-instant) var(--ease);
}
.dk-document-row:hover {
  background: var(--hover);
}
.dk-document-row.selected {
  background: var(--accent-soft);
}
.dk-document-toggle {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 9px;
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
.dk-document-toggle > :deep(.i) {
  flex-shrink: 0;
  color: var(--text-dim);
}
.dk-document-toggle .kind {
  flex-shrink: 0;
}
.dk-document-toggle .file-name {
  flex: 1;
  min-width: 0;
  font-weight: 400;
  font-size: var(--fs-xs);
  color: var(--text-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dk-document-toggle[aria-pressed='true'],
.dk-document-toggle[aria-pressed='true'] > :deep(.i) {
  color: var(--accent);
}
.dk-document-toggle:focus-visible,
.dk-document-copy:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: calc(var(--focus-width) * -1);
}
.dk-document-copy {
  flex-shrink: 0;
  color: var(--text-dim);
}
.dk-document-copy.done {
  color: var(--success);
}
</style>
