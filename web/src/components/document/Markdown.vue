<script setup>
import { useTemplateRef } from 'vue';
import { useMarkdown } from '@/composables/useMarkdown.js';

// Renders the Markdown of a ticket file into a host element. The text can hold raw HTML, so the
// composable sanitizes it before it is inserted.
const props = defineProps({
  source: { type: String, default: '' },
  // The project-relative path of the file the text came from, which relative links resolve against.
  path: { type: String, default: '' },
  // The tickets root, such as docs/dev.
  root: { type: String, default: '' },
});

const host = useTemplateRef('host');
const { onClick } = useMarkdown(props, host);
</script>

<template>
  <div ref="host" class="markdown" :data-path="path" @click="onClick"></div>
</template>

<style scoped>
/* The rendered HTML is inserted at runtime, so every rule for its elements reaches them through :deep */
.markdown {
  font-size: var(--fs-ui);
  line-height: 1.6;
  color: var(--text);
  overflow-wrap: anywhere;
}
.markdown > :deep(:first-child) {
  margin-top: 0;
}
.markdown > :deep(:last-child) {
  margin-bottom: 0;
}
.markdown :deep(p),
.markdown :deep(ul),
.markdown :deep(ol),
.markdown :deep(pre),
.markdown :deep(blockquote),
.markdown :deep(table) {
  margin: 0 0 10px;
}
.markdown :deep(ul),
.markdown :deep(ol) {
  padding-left: 20px;
}
.markdown :deep(li + li) {
  margin-top: 3px;
}
.markdown :deep(h1),
.markdown :deep(h2),
.markdown :deep(h3),
.markdown :deep(h4),
.markdown :deep(h5),
.markdown :deep(h6) {
  margin: 18px 0 6px;
}
.markdown :deep(h1) {
  font-size: var(--fs-title);
}
.markdown :deep(h2) {
  font-size: var(--fs-title-sm);
}
.markdown :deep(h3) {
  font-size: 17px;
}
.markdown :deep(h4),
.markdown :deep(h5),
.markdown :deep(h6) {
  font-size: var(--fs-ui);
}
.markdown :deep(code) {
  font-family: var(--font-mono);
  font-size: 0.86em;
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 5px;
  padding: 0 4px;
}
.markdown :deep(pre) {
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 10px 12px;
  overflow-x: auto;
}
.markdown :deep(pre code) {
  border: 0;
  padding: 0;
  background: none;
}
.markdown :deep(a) {
  text-underline-offset: 2px;
}
.markdown :deep(strong) {
  font-weight: 600;
}
.markdown :deep(blockquote) {
  padding: 2px 12px;
  border-left: 3px solid var(--border-strong);
  color: var(--text-dim);
}
.markdown :deep(table) {
  display: block;
  max-width: 100%;
  overflow-x: auto;
  border-collapse: collapse;
}
.markdown :deep(th),
.markdown :deep(td) {
  border: 1px solid var(--border);
  padding: 4px 8px;
  text-align: left;
}
.markdown :deep(hr) {
  border: 0;
  border-top: 1px solid var(--border);
  margin: 14px 0;
}
.markdown :deep(img) {
  max-width: 100%;
  height: auto;
}
.markdown :deep(.mermaid) {
  text-align: center;
  margin: 0 0 10px;
}
.markdown :deep(.mermaid svg) {
  vertical-align: baseline;
  max-width: 100%;
  height: auto;
}
.markdown :deep(.markdown-diagram-note) {
  color: var(--text-dim);
  font-size: var(--fs-md);
}
</style>
