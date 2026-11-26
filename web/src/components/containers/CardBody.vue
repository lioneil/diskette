<script setup>
import Block from '@/components/containers/Block.vue';
import { makeTagProps } from '@/props/makeTagProps.js';

/**
 * The body of a `Card`. A body that is the card's first child has padding above its content; a body after another
 * element starts under it with no space added. A card's own class sets another padding.
 */
const props = defineProps({
  ...makeTagProps(),
});
</script>

<template>
  <Block :tag="props.tag" class="card-body"><slot /></Block>
</template>

<style scoped>
:where(.card-body) {
  padding: 0 18px var(--space-4);
}

:where(.card-body:first-child) {
  padding-top: var(--space-4);
}

@media (max-width: 760px) {
  :where(.card-body) {
    padding: 0 14px 14px;
  }

  /* Both selectors have zero specificity, so without this rule the phone padding above sets a first body's top padding to 0. */
  :where(.card-body:first-child) {
    padding-top: 14px;
  }
}
</style>
