<script setup>
import Block from '@/components/containers/Block.vue';
import DescriptionDetails from '@/components/containers/DescriptionDetails.vue';
import DescriptionTerm from '@/components/containers/DescriptionTerm.vue';

// One term and its details, as the two cells of a row of a DescriptionList.
const props = defineProps({
  /** The term shown before the details. */
  term: { type: String, default: '' },
  /** Draws the term in the dim text color. */
  muted: { type: Boolean, default: false },
});
</script>

<template>
  <Block class="description-item">
    <DescriptionTerm :muted="props.muted">{{ props.term }}</DescriptionTerm>
    <DescriptionDetails><slot /></DescriptionDetails>
  </Block>
</template>

<style scoped>
.description-item {
  display: contents;
}
</style>
