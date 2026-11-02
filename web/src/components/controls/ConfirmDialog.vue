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
      <Modal v-if="isOpen" :title="request.title" :closable="false" @close="cancel">
        <ul v-if="request.items.length" class="dk-confirm-items">
          <li v-for="item in request.items" :key="item.code">
            <span class="dk-confirm-code">{{ item.code }}</span>
            <span class="dk-confirm-title">{{ item.title }}</span>
            <span class="dk-confirm-points">{{ item.points ? `${item.points} pts` : '' }}</span>
          </li>
        </ul>
        <p class="dk-confirm-text">{{ request.message }}</p>
        <form v-if="request.typed" @submit.prevent="confirm">
          <TextField
            v-model="typedText"
            autofocus
            required
            :label="`Type ${request.typed} to confirm`"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            @commit="confirm"
          />
        </form>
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
.dk-confirm-items {
  list-style: none;
  margin: 0;
  padding: 4px;
  max-height: 320px;
  overflow-y: auto;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--surface-2);
}
.dk-confirm-items li {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 10px;
  align-items: baseline;
  padding: 6px 8px;
  font-size: var(--fs-md);
  color: var(--text);
}
.dk-confirm-code,
.dk-confirm-points {
  font-size: var(--fs-xs);
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}
.dk-confirm-points {
  font-weight: 600;
}
.dk-confirm-title {
  overflow-wrap: anywhere;
}
.dk-confirm-items + .dk-confirm-text {
  margin: 14px 0 0;
}
</style>
