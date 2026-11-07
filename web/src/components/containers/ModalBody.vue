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
  <Block :tag="props.tag" :class="['modal-body', { flushed: flush }]"><slot /></Block>
</template>

<style scoped>
:where(.modal-body) {
  --modal-body-focus-room: calc(var(--focus-width) + var(--focus-offset));

  flex: 1;
  min-height: 0;
  overflow-y: auto;
  font-size: var(--fs-ui);
  color: var(--text-dim);
  margin: 0 -22px;
  padding: 0 22px;
}

/* The last body ends at the dialog's edge, so its scrollbar and content reach the padding */
:where(.modal-body:last-child) {
  margin-bottom: -22px;
  padding-bottom: 22px;
}

/* A flush body gives a focus ring room inside the dialog's clipped edge, and the margin takes that room back */
:where(.modal-body.flushed) {
  margin: calc(-1 * var(--modal-body-focus-room));
  padding: calc(16px + var(--modal-body-focus-room)) calc(18px + var(--modal-body-focus-room));
}

:where(.modal-body.flushed:last-child) {
  padding-bottom: calc(20px + var(--modal-body-focus-room));
}

.modal-body :where(p) {
  margin: 0 0 12px;
}

@media (max-width: 760px) {
  :where(.modal-body.flushed) {
    padding-left: calc(12px + var(--modal-body-focus-room));
    padding-right: calc(12px + var(--modal-body-focus-room));
  }
}
</style>
