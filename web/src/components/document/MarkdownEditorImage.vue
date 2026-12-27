<script setup>
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import Button from '@/components/controls/Button.vue';
import TextField from '@/components/controls/TextField.vue';
import { useMarkdownEditorImage } from '@/composables/useMarkdownEditorImage.js';

// The selected image's description, between the text and the main buttons, and removing the image.
const { isDescribing, alt, describe, leave, remove } = useMarkdownEditorImage();
</script>

<template>
  <Sheet
    v-if="isDescribing"
    bg-color="surface-2"
    border="t"
    class="markdown-editor-image"
    data-component="MarkdownEditorImage"
  >
    <Flex direction="column" gap="small">
      <TextField
        :model-value="alt ?? ''"
        autocomplete="off"
        hide-details
        label="Image description"
        placeholder="Describe the image"
        @commit="leave"
        @update:model-value="describe"
      />
      <Flex justify="end">
        <Button @click="remove">Remove image</Button>
      </Flex>
    </Flex>
  </Sheet>
</template>

<style scoped>
.markdown-editor-image {
  padding: calc(var(--space-2) + var(--space-0-5));
}
</style>
