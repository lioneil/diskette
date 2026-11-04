<script setup>
import Button from '@/components/controls/Button.vue';
import IconKeyboard from '@/components/icons/IconKeyboard.vue';
import { useShortcutsModal } from '@/composables/useShortcutsModal.js';

const { open } = useShortcutsModal();
</script>

<template>
  <Button
    icon
    size="x-small"
    class="dk-keys-btn"
    aria-label="Keyboard shortcuts"
    title="Keyboard shortcuts (?)"
    @click="open()"
  >
    <IconKeyboard />
  </Button>
</template>

<style scoped>
@media (max-width: 760px) {
  .dk-keys-btn {
    display: none;
  }
}
</style>
