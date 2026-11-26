<script setup>
import Block from '@/components/containers/Block.vue';
import { makeTagProps } from '@/props/makeTagProps.js';

/**
 * The body of a `Card`. A body that is the card's first child has padding above its content; a body after a
 * `CardHeader` starts under it with no space added. A card's own class sets another padding.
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
  padding: 0 18px 16px;
}

:where(.card-body:first-child) {
  padding-top: 16px;
}

@media (max-width: 760px) {
  :where(.card-body) {
    padding: 0 14px 14px;
  }

  :where(.card-body:first-child) {
    padding-top: 14px;
  }
}
</style>
