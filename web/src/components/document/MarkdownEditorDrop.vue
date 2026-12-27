<script setup>
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import { useMarkdownEditorImages } from '@/composables/useMarkdownEditorImages.js';

// The highlight over the editor while a file is held over it.
const { isDropping, isAttachable } = useMarkdownEditorImages();
</script>

<template>
  <Sheet v-if="isDropping && isAttachable" border class="markdown-editor-drop" rounded="control">
    <Flex class="markdown-editor-drop-label" gap="none" justify="center">Drop the image to add it</Flex>
  </Sheet>
</template>

<style scoped>
/* It takes no pointer events, so the drag stays over the editor's own content. The class is written twice to lift the
   fill and the dashed edge above the sheet's own. */
.markdown-editor-drop.markdown-editor-drop {
  position: absolute;
  inset: 0;
  z-index: 5;
  display: flex;
  flex-direction: column;
  justify-content: center;
  --sheet-bg-color: color-mix(in srgb, var(--surface) 82%, var(--accent));
  border-width: 2px;
  border-style: dashed;
  border-color: var(--accent);
  pointer-events: none;
}
/* The words stay in view over a text that is taller than the window. */
.markdown-editor-drop-label {
  position: sticky;
  top: var(--space-12);
  bottom: var(--space-12);
  font-weight: 600;
}
</style>
