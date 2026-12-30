<script setup>
import { computed, useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';
import { useMarkdown } from '@/composables/useMarkdown.js';

/**
 * Renders the Markdown of a ticket file or a wiki page into its element. The text can hold raw HTML, so the composable
 * sanitizes it before it is inserted.
 */
const props = defineProps({
  /** The Markdown text. */
  source: { type: String, default: '' },
  /** The project-relative path of the file the text came from, which relative links resolve against. */
  path: { type: String, default: '' },
  /** The tickets root, such as docs/dev. */
  root: { type: String, default: '' },
  /** The paths of the wiki's pages, given when the text is a wiki page. */
  pages: { type: /** @type {import('vue').PropType<string[]>} */ (Array), default: null },
  /** Whether it reads at the document drawer's larger size and looser spacing. */
  reading: { type: Boolean, default: false },
  /** `small` sets the text at the size comments use. */
  size: {
    type: /** @type {import('vue').PropType<'default' | 'small'>} */ (String),
    default: 'default',
    validator: (/** @type {string} */ v) => ['default', 'small'].includes(v),
  },
  /** Whether images are centered, each with its description underneath. */
  captions: { type: Boolean, default: false },
  /** Whether each `@handle` of a teammate is colored. */
  mentions: { type: Boolean, default: false },
  /** Whether a leading image or diagram narrows to the room a float above the text leaves, instead of dropping below it. */
  narrowLead: { type: Boolean, default: false },
});

/** @type {import('vue').ShallowRef<{ $el: HTMLElement } | null>} */
const block = useTemplateRef('host');
const host = computed(() => block.value?.$el ?? null);
const { onClick } = useMarkdown(props, host);
</script>

<template>
  <Block
    ref="host"
    :class="[
      'markdown',
      {
        'markdown-reading': props.reading,
        'markdown-small': props.size === 'small',
        'markdown-narrow-lead': props.narrowLead,
      },
    ]"
    :data-path="props.path"
    @click="onClick"
  />
</template>

<style scoped>
/* The rendered HTML is inserted at runtime, so every rule for its elements reaches them through :deep */
.markdown {
  font-size: var(--fs-ui);
  line-height: 1.6;
  color: var(--text);
  overflow-wrap: anywhere;
}
.markdown-small {
  font-size: var(--fs-md);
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
.markdown :deep(.markdown-table) {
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
.markdown :deep(.markdown-mention) {
  color: var(--accent);
}
.markdown :deep(.markdown-wiki-link-missing) {
  color: var(--error);
  text-decoration: underline dashed;
}
.markdown :deep(blockquote) {
  padding: 1px 0 1px 12px;
  border-left: 3px solid var(--border-strong);
  color: var(--text-dim);
}
.markdown :deep(.markdown-table) {
  overflow-x: auto;
}
.markdown :deep(table) {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--fs-md);
}
.markdown :deep(th),
.markdown :deep(td) {
  border: 1px solid var(--border-strong);
  padding: 4px 10px;
  text-align: left;
  /* Unlike anywhere, break-word keeps a column as wide as its longest word */
  overflow-wrap: break-word;
}
.markdown :deep(th) {
  background: var(--surface-2);
  white-space: nowrap;
}
.markdown :deep(hr) {
  border: 0;
  border-top: 1px solid var(--border-strong);
  margin: 14px 0;
}
.markdown :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: var(--radius-sm);
}
.markdown :deep(.markdown-figure) {
  display: inline-grid;
  grid-template-columns: fit-content(100%);
  justify-content: center;
  width: 100%;
  margin: 6px 0 8px;
  vertical-align: top;
}
.markdown :deep(.markdown-figure img) {
  display: block;
  justify-self: center;
}
.markdown :deep(.markdown-diagram) {
  text-align: center;
  margin: 0 0 10px;
}
.markdown :deep(.markdown-diagram svg) {
  vertical-align: baseline;
  max-width: 100%;
  height: auto;
}
.markdown-narrow-lead > :deep(p:first-child > .markdown-figure:first-child),
.markdown-narrow-lead > :deep(p:first-child > a:first-child > .markdown-figure) {
  display: grid;
  width: auto;
}
.markdown-narrow-lead > :deep(.markdown-diagram:first-child) {
  display: flow-root;
}
.markdown :deep(.markdown-diagram-note) {
  color: var(--text-dim);
  font-size: var(--fs-md);
}
.markdown-reading {
  font-size: var(--fs-base);
  line-height: 1.7;
}
.markdown-reading :deep(h1) {
  font-size: var(--fs-title-lg);
  line-height: 1.2;
  color: var(--heading);
  margin: 0 0 12px;
}
.markdown.markdown-reading :deep(h2) {
  font-size: 21px;
  line-height: 1.25;
  color: var(--heading);
  margin: 36px 0 8px;
}
.markdown.markdown-reading :deep(h3) {
  font-size: var(--fs-title-sm);
  line-height: 1.3;
  color: var(--heading);
  margin: 26px 0 6px;
}
.markdown-reading :deep(:is(h1, h2, h3)) {
  scroll-margin-top: 16px;
}
.markdown.markdown-reading :deep(:is(p, ul, ol, pre, .markdown-table)) {
  margin: 0 0 14px;
}
.markdown-reading :deep(:is(ul, ol)) {
  padding-left: 22px;
}
.markdown-reading :deep(li + li) {
  margin-top: 6px;
}
.markdown-reading :deep(pre) {
  font-size: 13px;
  line-height: 1.55;
  padding: 12px 14px;
}
.markdown-reading :deep(table) {
  font-size: var(--fs-md);
  line-height: 1.5;
}
.markdown-reading :deep(:is(th, td)) {
  padding: 6px 10px;
  vertical-align: top;
}
@media (max-width: 760px) {
  .markdown-reading :deep(h1) {
    font-size: var(--fs-title);
  }
}
</style>
