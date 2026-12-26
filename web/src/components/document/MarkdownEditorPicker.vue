<script setup>
import Block from '@/components/containers/Block.vue';
import TextField from '@/components/controls/TextField.vue';
import { useMarkdownEditorImages } from '@/composables/useMarkdownEditorImages.js';

// The hidden file field that Insert image opens.
const { onPick, onPickCancel, ignoreValue } = useMarkdownEditorImages();
</script>

<template>
  <Block data-component="MarkdownEditorPicker" hidden @cancel="onPickCancel">
    <!-- The value is held empty: a file field refuses any other value being written back to it. A closed picker is
         heard on the block, since the field has a cancel event of its own for Escape. -->
    <TextField
      accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml"
      aria-label="Image files"
      model-value=""
      multiple
      type="file"
      @change="onPick"
      @update:model-value="ignoreValue"
    />
  </Block>
</template>
