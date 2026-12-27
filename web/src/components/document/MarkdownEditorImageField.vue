<script setup>
import Button from '@/components/controls/Button.vue';
import TextField from '@/components/controls/TextField.vue';
import IconSave from '@/components/icons/IconSave.vue';
import { useMarkdownEditorImage } from '@/composables/useMarkdownEditorImage.js';

// The field for the selected image's description. Typing changes the description at once, and Save or Enter returns to
// the text.
defineProps({
  /** The image's description. */
  alt: { type: String, required: true },
});

const { describe, leave } = useMarkdownEditorImage();
</script>

<template>
  <TextField
    :model-value="alt"
    aria-label="Image description"
    autocomplete="off"
    class="markdown-editor-image-field"
    data-component="MarkdownEditorImageField"
    hide-details
    placeholder="Describe the image"
    @commit="leave"
    @update:model-value="describe"
  >
    <template #append-inner>
      <Button
        aria-label="Save description"
        class="markdown-editor-image-field-save"
        icon
        size="small"
        title="Save description"
        @click="leave"
      >
        <IconSave />
      </Button>
    </template>
  </TextField>
</template>

<style scoped>
.markdown-editor-image-field {
  min-width: min(260px, 100%);
  margin-top: 8px;
}
.markdown-editor-image-field-save {
  margin-right: 4px;
}
</style>
