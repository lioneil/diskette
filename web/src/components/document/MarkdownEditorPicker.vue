<script setup>
import FileField from '@/components/controls/FileField.vue';
import { useMarkdownEditorImages } from '@/composables/useMarkdownEditorImages.js';

// The hidden file field that Insert image opens.
const { onPick, onPickCancel } = useMarkdownEditorImages();
</script>

<template>
  <FileField
    accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml"
    aria-label="Image files"
    data-component="MarkdownEditorPicker"
    hidden
    multiple
    @cancel="onPickCancel"
    @change="onPick"
  />
</template>
