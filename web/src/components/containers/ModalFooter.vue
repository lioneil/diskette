<script setup>
import Flex from '@/components/containers/Flex.vue';
import { useModal } from '@/composables/useModal.js';

/** The action row of a `Modal`, with its buttons at the end. */
const { flush } = useModal();
</script>

<template>
  <Flex justify="end" gap="default" :class="['modal-footer', { 'modal-footer-flush': flush }]"><slot /></Flex>
</template>

<style scoped>
.modal-footer {
  margin-top: 20px;
}

.modal-footer.modal-footer-flush {
  margin: 0;
  padding: 10px 18px;
  border-top: 1px solid var(--border);
  justify-content: flex-start;
}
</style>
