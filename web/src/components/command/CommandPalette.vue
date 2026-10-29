<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import CommandPaletteDialog from '@/components/command/CommandPaletteDialog.vue';
import { useCommandPalette } from '@/composables/useCommandPalette.js';

// The palette over the command center. Its dialog mounts on every opening, so the highlighted row and
// the search results start fresh each time.
const { isOpen } = useCommandPalette();
</script>

<template>
  <Teleport to="body">
    <FadeTransition>
      <CommandPaletteDialog v-if="isOpen" />
    </FadeTransition>
  </Teleport>
</template>
