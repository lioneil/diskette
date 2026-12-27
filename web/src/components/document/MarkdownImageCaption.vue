<script setup>
import Block from '@/components/containers/Block.vue';

// The words under an image, which repeat its alternative text and so are hidden from assistive technology.
defineProps({
  /** The image's description, empty for one still to be written. */
  text: { type: String, default: '' },
  /** Whether a click on the words edits them. */
  clickable: { type: Boolean, default: false },
});
</script>

<template>
  <Block
    :class="[
      'markdown-image-caption',
      { 'markdown-image-caption-empty': !text, 'markdown-image-caption-clickable': clickable },
    ]"
    aria-hidden="true"
    tag="span"
  >
    {{ text || 'Describe the image' }}
  </Block>
</template>

<style scoped>
.markdown-image-caption {
  display: block;
  margin-top: 6px;
  font-size: var(--fs-ui);
  line-height: 1.4;
  text-align: center;
  white-space: normal;
  overflow-wrap: anywhere;
  color: var(--text-dim);
}
.markdown-image-caption-empty {
  font-style: italic;
}
.markdown-image-caption-clickable {
  cursor: pointer;
}
</style>
