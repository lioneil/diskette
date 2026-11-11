<script setup>
import { computed } from 'vue';
import Block from '@/components/containers/Block.vue';
import Grid from '@/components/containers/Grid.vue';

// A page's body in two parts: an aside and the main content. The aside comes first in the DOM so it is reached first,
// and is drawn on the right, sticky, when beside is set; otherwise it is drawn above the main content.
const props = defineProps({
  /** Draws the aside in a column on the right of the main content. */
  beside: { type: Boolean, default: false },
  /** The width of the aside's column when it is beside the main content. */
  asideWidth: { type: String, default: '232px' },
});

const template = computed(() => (props.beside ? `minmax(0, 1fr) ${props.asideWidth}` : ''));
</script>

<template>
  <Grid :template="template" :gap="props.beside ? 'x-large' : 'large'">
    <Block :class="['page-body-aside', { 'page-body-aside-beside': props.beside }]"><slot name="aside" /></Block>
    <Block :class="['page-body-main', { 'page-body-main-beside': props.beside }]"><slot /></Block>
  </Grid>
</template>

<style scoped>
.page-body-aside-beside {
  grid-column: 2;
  grid-row: 1;
  position: sticky;
  /* A sticky top is measured inside the scroller's padding, which already gives the 16px under the header */
  top: 0;
  align-self: start;
}

.page-body-main {
  min-width: 0;
}

.page-body-main-beside {
  grid-column: 1;
  grid-row: 1;
}
</style>
