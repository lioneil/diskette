<script setup>
const props = defineProps({
  /** Which edge the details line up with. */
  align: { type: /** @type {import('vue').PropType<'start' | 'end'>} */ (String), default: 'start' },
});
</script>

<template>
  <dd :class="['description-details', { 'description-details-end': props.align === 'end' }]"><slot /></dd>
</template>

<style scoped>
.description-details {
  margin: 0;
}

.description-details-end {
  text-align: end;
}
</style>
