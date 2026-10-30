<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Button from './Button.vue';
import Modal from './Modal.vue';
import TextField from './TextField.vue';
import { useConfirm } from '@/composables/useConfirm.js';

// The app's one confirm dialog, driven by useConfirm. The cancel button takes the focus unless a typed field is shown.
const { request, typedText, isOpen, ready, confirm, cancel } = useConfirm();
</script>

<template>
  <Teleport to="body">
    <FadeTransition>
      <Modal v-if="isOpen" :title="request.title" backdrop-class="dk-dialog" :closable="false" @close="cancel">
        <p class="dk-confirm-text">{{ request.message }}</p>
        <TextField
          v-if="request.typed"
          v-model="typedText"
          autofocus
          :label="`Type ${request.typed} to confirm`"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          @commit="confirm"
        />
        <template #foot>
          <Button v-autofocus="!request.typed" @click="cancel">{{ request.cancel }}</Button>
          <Button variant="primary" :disabled="!ready" @click="confirm">{{ request.action }}</Button>
        </template>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
.dk-confirm-text {
  margin: 0 0 14px;
  font-size: var(--fs-ui);
  color: var(--text-dim);
}
@media (max-width: 760px) {
  .backdrop.dk-dialog {
    align-items: flex-end;
    padding: 0;
  }
  .dk-dialog :deep(.dialog) {
    max-width: none;
    border-radius: var(--radius-dialog) var(--radius-dialog) 0 0;
    padding-bottom: calc(22px + env(safe-area-inset-bottom));
  }
}
</style>
