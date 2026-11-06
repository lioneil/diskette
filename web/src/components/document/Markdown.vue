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
  <div ref="host" class="dk-md" :data-path="path" @click="onClick"></div>
</template>

<style scoped>
/* The rendered HTML is inserted at runtime, so every rule for its elements reaches them through :deep */
.dk-md {
  font-size: var(--fs-ui);
  line-height: 1.6;
  color: var(--text);
  overflow-wrap: anywhere;
}
.dk-md > :deep(:first-child) {
  margin-top: 0;
}
.dk-md > :deep(:last-child) {
  margin-bottom: 0;
}
.dk-md :deep(p),
.dk-md :deep(ul),
.dk-md :deep(ol),
.dk-md :deep(pre),
.dk-md :deep(blockquote),
.dk-md :deep(table) {
  margin: 0 0 10px;
}
.dk-md :deep(ul),
.dk-md :deep(ol) {
  padding-left: 20px;
}
.dk-md :deep(li + li) {
  margin-top: 3px;
}
.dk-md :deep(h1),
.dk-md :deep(h2),
.dk-md :deep(h3),
.dk-md :deep(h4),
.dk-md :deep(h5),
.dk-md :deep(h6) {
  margin: 18px 0 6px;
}
.dk-md :deep(h1) {
  font-size: var(--fs-title);
}
.dk-md :deep(h2) {
  font-size: var(--fs-title-sm);
}
.dk-md :deep(h3) {
  font-size: 17px;
}
.dk-md :deep(h4),
.dk-md :deep(h5),
.dk-md :deep(h6) {
  font-size: var(--fs-ui);
}
.dk-md :deep(code) {
  font-family: var(--font-mono);
  font-size: 0.86em;
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 5px;
  padding: 0 4px;
}
.dk-md :deep(pre) {
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 10px 12px;
  overflow-x: auto;
}
.dk-md :deep(pre code) {
  border: 0;
  padding: 0;
  background: none;
}
.dk-md :deep(a) {
  text-underline-offset: 2px;
}
.dk-md :deep(strong) {
  font-weight: 600;
}
.dk-md :deep(blockquote) {
  padding: 2px 12px;
  border-left: 3px solid var(--border-strong);
  color: var(--text-dim);
}
.dk-md :deep(table) {
  display: block;
  max-width: 100%;
  overflow-x: auto;
  border-collapse: collapse;
}
.dk-md :deep(th),
.dk-md :deep(td) {
  border: 1px solid var(--border);
  padding: 4px 8px;
  text-align: left;
}
.dk-md :deep(hr) {
  border: 0;
  border-top: 1px solid var(--border);
  margin: 14px 0;
}
.dk-md :deep(img) {
  max-width: 100%;
  height: auto;
}
.dk-md :deep(.mermaid) {
  text-align: center;
  margin: 0 0 10px;
}
.dk-md :deep(.mermaid svg) {
  vertical-align: baseline;
  max-width: 100%;
  height: auto;
}
.dk-md :deep(.dk-diagram-note) {
  color: var(--text-dim);
  font-size: var(--fs-md);
}
</style>
