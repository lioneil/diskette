<script setup>
import Block from '@/components/containers/Block.vue';
import { useModal } from '@/composables/useModal.js';

/** The scrolling body of a `Modal`. Attributes, such as a form's `@submit.prevent`, reach its element. */
const props = defineProps({
  /** The element to render, such as `form` for a body that submits. */
  tag: { type: String, default: 'div' },
});
const { flush } = useModal();
</script>

<template>
  <Block :tag="props.tag" :class="['modal-body', { 'modal-body-flush': flush }]"><slot /></Block>
</template>

<style scoped>
.modal-body {
  --modal-body-focus-room: calc(var(--focus-width) + var(--focus-offset));

  flex: 1;
  min-height: 0;
  overflow-y: auto;
  font-size: var(--fs-ui);
  color: var(--text-dim);
  margin: 0 calc(-22px - var(--modal-body-focus-room));
  padding: 0 calc(22px + var(--modal-body-focus-room));
}

/* The last body ends at the dialog's edge, so its scrollbar and content reach the padding */
.modal-body:last-child {
  margin-bottom: calc(-22px - var(--modal-body-focus-room));
  padding-bottom: calc(22px + var(--modal-body-focus-room));
}

.modal-body.modal-body-flush {
  margin: 0;
  padding: 4px 22px 24px;
}

.modal-body :where(p) {
  margin: 0 0 12px;
}

@media (max-width: 760px) {
  .modal-body.modal-body-flush {
    padding: 0 16px 20px;
  }
}
</style>
