<script setup>
import { makeTagProps } from '@/props/makeTagProps.js';

/** A bare element with no styling of its own; `tag` picks the element it renders. */
const props = defineProps({
  ...makeTagProps(),
});
</script>

<template>
  <component :is="props.tag" class="block"><slot /></component>
</template>
