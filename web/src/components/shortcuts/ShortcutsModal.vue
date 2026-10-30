<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Kbd from '@/components/controls/Kbd.vue';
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
            <dt>Search tickets</dt>
            <dd><Kbd mod /><Kbd>P</Kbd></dd>
            <dt>Run a command</dt>
            <dd><Kbd mod /><Kbd>Shift</Kbd><Kbd>P</Kbd></dd>
            <dt>Open settings</dt>
            <dd><Kbd mod /><Kbd>,</Kbd></dd>
            <dt>Filter the board</dt>
            <dd><Kbd>/</Kbd></dd>
            <dt>New ticket</dt>
            <dd><Kbd>c</Kbd></dd>
            <dt>Move between cards</dt>
            <dd><Kbd>←</Kbd><Kbd>↑</Kbd><Kbd>↓</Kbd><Kbd>→</Kbd></dd>
            <dt>Move the focused card</dt>
            <dd><Kbd>Alt</Kbd><Kbd>←</Kbd><Kbd>↑</Kbd><Kbd>↓</Kbd><Kbd>→</Kbd></dd>
            <dt>Open the focused ticket</dt>
            <dd><Kbd>Enter</Kbd></dd>
            <dt>Close the ticket or a dialog</dt>
            <dd><Kbd>Esc</Kbd></dd>
            <dt>Toggle the sidebar</dt>
            <dd><Kbd>[</Kbd></dd>
            <dt>Show this list</dt>
            <dd><Kbd>?</Kbd></dd>
          </dl>
        </div>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
.dk-keys {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 10px 20px;
  margin: 0;
  font-size: var(--fs-md);
  color: var(--text);
}
.dk-keys dd {
  margin: 0;
  display: inline-flex;
  gap: 4px;
  justify-content: flex-end;
}

@media (max-width: 760px) {
  .backdrop.dk-shortcuts {
    align-items: flex-end;
    padding: 0;
  }
  .dk-shortcuts :deep(.dialog) {
    max-width: none;
    border-radius: var(--radius-dialog) var(--radius-dialog) 0 0;
    max-height: 90dvh;
    padding-bottom: calc(22px + env(safe-area-inset-bottom));
  }
  .backdrop.dk-shortcuts:not(.dk-leaving) :deep(.dialog) {
    animation: dk-sheet-in var(--dur) var(--ease-out);
  }
  .backdrop.dk-shortcuts.dk-leaving :deep(.dialog) {
    animation: dk-sheet-out 140ms var(--ease) forwards;
  }
}
</style>
