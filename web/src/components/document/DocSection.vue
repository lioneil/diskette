<script setup>
import { useTemplateRef } from 'vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import IconExternalLink from '@/components/icons/IconExternalLink.vue';
import IconInfo from '@/components/icons/IconInfo.vue';
import Button from '@/components/controls/Button.vue';
import Markdown from './Markdown.vue';
import CopyButton from '@/components/controls/CopyButton.vue';
import { useDocumentFile } from '@/composables/useDocumentFile.js';

// One document of a ticket, as a Gesso accordion read as a file row. It is collapsed until opened,
// and fetches the file the first time.
const props = defineProps({
  doc: { type: Object, required: true },
  root: { type: String, default: '' },
  // True when the route names this document, which opens it and scrolls it into view.
  target: { type: Boolean, default: false },
});

const el = useTemplateRef('el');
const { text, failure, loading, fileName, kind, icon, fileUrl, copyPath, onToggle } = useDocumentFile(
  () => props.doc,
  el,
  () => props.target,
);
</script>

<template>
  <details ref="el" class="accordion" :data-kind="doc.kind" @toggle="onToggle">
    <summary>
      <component :is="icon" />{{ kind }}<span class="fn">{{ fileName }}</span>
      <CopyButton
        class="xs dk-doc-copy"
        :aria-label="`Copy the path of ${fileName}`"
        title="Copy path"
        :copy="copyPath"
      />
      <IconChevronDown />
    </summary>
    <div class="acc-body">
      <div class="dk-doc-body">
        <div v-if="loading" class="sk" aria-label="Loading the document">
          <div class="skeleton"></div>
          <div class="skeleton" style="width: 92%"></div>
          <div class="skeleton" style="width: 70%"></div>
        </div>
        <p v-else-if="failure" class="info-note warning" role="alert">
          <IconInfo /><span>{{ failure.message }} {{ failure.hint }}</span>
        </p>
        <template v-else-if="text !== null">
          <Markdown v-if="text.trim()" :source="text" :path="doc.path" :root="root" />
          <div v-else class="dk-md dk-empty">This file is empty.</div>
          <div class="dk-doc-foot">
            <Button variant="link" size="sm" :href="fileUrl" target="_blank" rel="noopener">
              Open file <IconExternalLink />
            </Button>
          </div>
        </template>
      </div>
    </div>
  </details>
</template>

<style scoped>
/* Documents: Gesso accordions, read as file rows */
.dk-docs .accordion summary {
  justify-content: flex-start;
  gap: 9px;
  padding: 11px 0;
  text-transform: none;
  letter-spacing: 0;
  font-size: var(--fs-md);
  font-weight: 600;
  color: var(--text);
}
.dk-docs .accordion summary > .i:first-child {
  color: var(--text-dim);
}
.dk-docs .accordion summary .fn {
  flex: 1;
  min-width: 0;
  font-weight: 400;
  font-size: var(--fs-xs);
  color: var(--text-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dk-docs .accordion summary .dk-doc-copy {
  margin: -2px 0;
  color: var(--text-dim);
}
.dk-docs .accordion summary .dk-doc-copy :deep(.i),
.dk-docs .accordion[open] summary .dk-doc-copy :deep(.i) {
  transform: none;
}
.dk-docs .accordion[open] summary .i:first-child {
  transform: none;
}

.dk-docs .accordion summary .dk-doc-copy.done {
  color: var(--success);
}
.dk-docs .accordion[open] .acc-body {
  animation: dk-drop var(--dur) var(--ease-out);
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
.dk-doc-foot {
  display: flex;
  justify-content: flex-end;
  margin-top: 4px;
}

/* The note for an empty file reads like rendered Markdown text */
.dk-md {
  font-size: var(--fs-ui);
  line-height: 1.6;
  color: var(--text);
  overflow-wrap: anywhere;
}
.dk-md.dk-empty {
  color: var(--text-dim);
}
</style>
