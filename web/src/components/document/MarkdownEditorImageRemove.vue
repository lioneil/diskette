<script setup>
import Sheet from '@/components/containers/Sheet.vue';
import Button from '@/components/controls/Button.vue';
import IconTrash2 from '@/components/icons/IconTrash2.vue';
import { useMarkdownEditorImage } from '@/composables/useMarkdownEditorImage.js';

// The button over an image's top right corner that takes it out of the text. It shows on the selected image, under the
// pointer and on keyboard focus.
defineProps({
  /** The image. */
  image: {
    type: /** @type {import('vue').PropType<import('@/composables/useMarkdownEditorImage.js').ShownImage>} */ (Object),
    required: true,
  },
});

const { remove } = useMarkdownEditorImage();
</script>

<template>
  <Sheet
    :class="['markdown-editor-image-remove', { 'markdown-editor-image-remove-shown': image.isSelected }]"
    border
    border-color="strong"
    elevation="raise"
    rounded="small"
    tag="span"
  >
    <Button
      aria-label="Remove image"
      class="markdown-editor-image-remove-button"
      icon
      size="small"
      title="Remove image"
      @click="remove(image)"
    >
      <IconTrash2 />
    </Button>
  </Sheet>
</template>

<style scoped>
/* Hidden, it takes no press, so a tap on an image's corner never removes it unseen. On an image too short to hold it
   above the middle, it rises past the top edge, so a press in the middle of a small image selects it. */
.markdown-editor-image-remove {
  --markdown-editor-image-remove-size: 30px;
  position: absolute;
  top: min(8px, 50% - var(--markdown-editor-image-remove-size) - 2px);
  right: 8px;
  display: flex;
  opacity: 0;
  pointer-events: none;
}
@media (max-width: 640px) {
  .markdown-editor-image-remove {
    --markdown-editor-image-remove-size: 42px;
  }
}
.markdown-editor-image-remove-shown,
.markdown-editor-image-remove:has(:focus-visible) {
  opacity: 1;
  pointer-events: auto;
}
/* A touch screen keeps the hover of the last tap, so only a pointer that hovers shows the button that way. */
@media (hover: hover) {
  [data-image-frame]:hover .markdown-editor-image-remove {
    opacity: 1;
    pointer-events: auto;
  }
}
.markdown-editor-image-remove .markdown-editor-image-remove-button {
  color: var(--text);
}
.markdown-editor-image-remove .markdown-editor-image-remove-button:not([aria-disabled]):hover {
  color: var(--error);
}
</style>
