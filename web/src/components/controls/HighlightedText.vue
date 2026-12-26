<script setup>
import { makeColorProps } from '@/props/makeColorProps.js';

/** A line of text with the matched parts in bold, such as a search result. A color other than `default` paints them too. */
const props = defineProps({
  ...makeColorProps(),
  /** The text split in order, where `mark` is true for a part to highlight. */
  parts: { type: /** @type {import('vue').PropType<{ text: string, mark?: boolean }[]>} */ (Array), default: () => [] },
});
</script>

<template>
  <span class="highlighted-text"
    ><template v-for="(part, index) in props.parts" :key="index"
      ><mark v-if="part.mark" :data-color="props.color" class="highlighted-text-mark">{{ part.text }}</mark
      ><template v-else>{{ part.text }}</template></template
    ></span
  >
</template>

<style scoped>
.highlighted-text-mark {
  background: none;
  color: inherit;
  font-weight: 700;
}
.highlighted-text-mark:not([data-color='default']) {
  color: var(--color);
}
</style>
