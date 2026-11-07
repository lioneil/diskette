<script setup>
/** A line of text with the matched parts in bold, such as a search result. */
const props = defineProps({
  /** The text split in order, where `mark` is true for a part to highlight. */
  parts: { type: /** @type {import('vue').PropType<{ text: string, mark?: boolean }[]>} */ (Array), default: () => [] },
});
</script>

<template>
  <span class="highlighted-text"
    ><template v-for="(part, index) in props.parts" :key="index"
      ><mark v-if="part.mark" class="highlighted-text-mark">{{ part.text }}</mark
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
</style>
