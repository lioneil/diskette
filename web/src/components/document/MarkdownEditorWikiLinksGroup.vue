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
  padding: var(--space-1-5) calc(var(--space-2) + var(--space-0-5)) var(--space-0-5);
  font-size: var(--fs-2xs);
  font-weight: 600;
  line-height: 16px;
  color: var(--text-dim);
}
/* Scrolling to the first row of the group shows the heading above it too: --space-6 is the height of the heading, the
   16px of its line and its padding above and below. */
.markdown-editor-wiki-links-group-heading + :slotted(*) {
  scroll-margin-top: var(--space-6);
}
</style>
