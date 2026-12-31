<script setup>
import { useId } from 'vue';
import Block from '@/components/containers/Block.vue';

// One group of the list that opens on [[ in the Markdown editor: its rows under a heading that names them.
const props = defineProps({
  /** The heading of the group, which is also its name to assistive technology. */
  title: { type: String, required: true },
});

const headingId = useId();
</script>

<template>
  <Block :aria-labelledby="headingId" role="group">
    <Block :id="headingId" class="markdown-editor-wiki-links-group-heading">{{ props.title }}</Block>
    <slot />
  </Block>
</template>

<style scoped>
.markdown-editor-wiki-links-group-heading {
  padding: 6px 10px 3px;
  font-size: var(--fs-2xs);
  font-weight: 600;
  line-height: 16px;
  color: var(--text-dim);
}
/* Scrolling to the first row of the group shows the heading above it too. */
.markdown-editor-wiki-links-group-heading + :slotted(*) {
  scroll-margin-top: 25px;
}
</style>
