<script setup>
import Flex from '@/components/containers/Flex.vue';
import { useModal } from '@/composables/useModal.js';

/** The action row of a `Modal`. */
defineProps({
  /** Where the footer's items line up. */
  justify: {
    type: /** @type {import('vue').PropType<'start' | 'end'>} */ (String),
    default: 'end',
  },
});
const { flush } = useModal();
</script>

<template>
  <Flex :justify="justify" gap="default" :class="['modal-footer', { flushed: flush }]"><slot /></Flex>
</template>

<style scoped>
.modal-footer {
  margin-top: 20px;
}

.modal-footer.flushed {
  margin: 0;
  padding: 12px 18px;
  border-top: 1px solid var(--border);
}
</style>
