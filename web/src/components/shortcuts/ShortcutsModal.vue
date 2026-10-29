<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Kbd from '@/components/controls/Kbd.vue'
import Modal from '@/components/controls/Modal.vue';
import { useShortcutsModal } from '@/composables/useShortcutsModal.js';

const { isOpen, close } = useShortcutsModal();
</script>

<template>
  <Teleport to="body">
    <FadeTransition>
      <Modal v-if="isOpen" title="Keyboard shortcuts" backdrop-class="dk-shortcuts" autofocus-close @close="close">
      <div class="dialog-body">
        <dl class="dk-keys">
          <dt>Search tickets</dt><dd><Kbd mod /><Kbd>K</Kbd></dd>
          <dt>Run a command</dt><dd><Kbd mod /><Kbd>Shift</Kbd><Kbd>P</Kbd></dd>
          <dt>Open settings</dt><dd><Kbd mod /><Kbd>,</Kbd></dd>
          <dt>Filter the board</dt><dd><Kbd>/</Kbd></dd>
          <dt>Move between cards</dt><dd><Kbd>←</Kbd><Kbd>↑</Kbd><Kbd>↓</Kbd><Kbd>→</Kbd></dd>
          <dt>Open the focused ticket</dt><dd><Kbd>Enter</Kbd></dd>
          <dt>Close the ticket or a dialog</dt><dd><Kbd>Esc</Kbd></dd>
          <dt>Toggle the sidebar</dt><dd><Kbd>[</Kbd></dd>
          <dt>Show this list</dt><dd><Kbd>?</Kbd></dd>
        </dl>
      </div>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>
