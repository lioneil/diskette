<script setup>
import Button from '@/components/controls/Button.vue';
import IconKeyboard from '@/components/icons/IconKeyboard.vue';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useShortcutsModal } from '@/composables/useShortcutsModal.js';

const { open } = useShortcutsModal();
const isPhone = useMediaQuery('(max-width: 760px)');
</script>

<template>
  <Button
    v-if="!isPhone"
    icon
    size="x-small"
    aria-label="Keyboard shortcuts"
    title="Keyboard shortcuts (?)"
    @click="open()"
  >
    <IconKeyboard />
  </Button>
</template>
