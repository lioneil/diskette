<script setup>
import MarkdownEditorImageField from '@/components/document/MarkdownEditorImageField.vue';
import MarkdownEditorImageRemove from '@/components/document/MarkdownEditorImageRemove.vue';
import MarkdownImageCaption from '@/components/document/MarkdownImageCaption.vue';
import { useMarkdownEditorImage } from '@/composables/useMarkdownEditorImage.js';

// What one image of the Visual tab shows with it, drawn into the elements the editor gave the image: its description
// underneath, or the field that edits it while the image is selected, and the Remove button over its corner.
defineProps({
  /** The image. */
  image: {
    type: /** @type {import('vue').PropType<import('@/composables/useMarkdownEditorImage.js').ShownImage>} */ (Object),
    required: true,
  },
});

const { isEditable, open } = useMarkdownEditorImage();
</script>

<template>
  <Teleport :to="image.below">
    <MarkdownEditorImageField v-if="image.isSelected && isEditable" :alt="image.alt" />
    <MarkdownImageCaption v-else :clickable="isEditable" :text="image.alt" @click="open(image)" @mousedown.prevent />
  </Teleport>
  <Teleport v-if="isEditable" :to="image.corner">
    <MarkdownEditorImageRemove :image="image" />
  </Teleport>
</template>
