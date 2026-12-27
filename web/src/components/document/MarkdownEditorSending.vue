<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import { useMarkdownEditorImages } from '@/composables/useMarkdownEditorImages.js';

// The row that names the file being sent: in the Visual tab's text where the image will go, and under the source on the
// Markdown tab.
const { sending, row, isInText } = useMarkdownEditorImages();
</script>

<template>
  <Teleport :disabled="!isInText" :to="row">
    <Sheet
      v-if="sending"
      :class="['markdown-editor-sending', { 'markdown-editor-sending-under': !isInText }]"
      bg-color="surface-2"
      border
      border-color="strong"
      data-component="MarkdownEditorSending"
      rounded="control"
    >
      <Flex align="center" gap="default">
        <Block aria-hidden="true" class="markdown-editor-sending-spinner" tag="span" />
        <Block tag="span">Adding {{ sending }}…</Block>
      </Flex>
    </Sheet>
  </Teleport>
</template>

<style scoped>
/* Written twice, which lifts the dashed edge above the sheet's solid one. */
.markdown-editor-sending.markdown-editor-sending {
  margin: var(--space-2) 0;
  padding: calc(var(--space-2) + var(--space-0-5)) var(--space-3);
  border-style: dashed;
  font-size: var(--fs-ui);
  color: var(--text-dim);
  overflow-wrap: anywhere;
}
/* Under the source there is no text padding to inset the row. */
.markdown-editor-sending-under.markdown-editor-sending {
  margin-inline: calc(var(--space-2) + var(--space-0-5));
}
.markdown-editor-sending-spinner {
  flex: none;
  width: 14px;
  height: 14px;
  border: 2px solid var(--border-strong);
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: spin 0.9s linear infinite;
}
@media (prefers-reduced-motion: reduce) {
  .markdown-editor-sending-spinner {
    animation: none;
  }
}
</style>
