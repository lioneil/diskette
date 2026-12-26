<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Modal from '@/components/containers/Modal.vue';
import ShortcutsList from '@/components/shortcuts/ShortcutsList.vue';
import { useShortcutsModal } from '@/composables/useShortcutsModal.js';

/**
 * The Keyboard shortcuts dialog: the groups of the shared shortcut table, the same rows the key handlers read, with a
 * search. Rows that change tickets are left out for a viewer without write access, and the Planning rows and group are
 * left out while the project uses no sprints.
 */
const { isOpen, close } = useShortcutsModal();
</script>

<template>
  <Teleport to="body">
    <FadeTransition>
      <Modal v-if="isOpen" max-width="1080" title="Keyboard shortcuts" @close="close">
        <ShortcutsList />
      </Modal>
    </FadeTransition>
  </Teleport>
</template>
