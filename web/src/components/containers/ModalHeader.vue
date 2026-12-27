<script setup>
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import IconX from '@/components/icons/IconX.vue';
import { useModal } from '@/composables/useModal.js';

/**
 * The header row of a `Modal`: its title, anything in the slot, and the close button. The `prepend` slot draws before
 * the title, such as a back button. `Modal` draws the header for its `title`; a dialog with its own heading row puts
 * one in the default slot.
 */
const props = defineProps({
  /** The heading text, which the dialog names itself by. */
  title: { type: String, default: '' },
});
const { close, closable, autofocusClose, flush, titleId } = useModal();
</script>

<template>
  <Flex :class="['modal-header', { flushed: flush }]" align="center" justify="space-between">
    <Flex v-if="$slots.prepend" align="center" class="modal-header-lead" gap="none">
      <slot name="prepend" />
      <h2 :id="titleId" class="modal-header-title">{{ props.title }}</h2>
    </Flex>
    <h2 v-else-if="props.title" :id="titleId" class="modal-header-title">{{ props.title }}</h2>
    <slot />
    <Button v-if="closable" v-autofocus="autofocusClose" aria-label="Close" icon @click="close()">
      <IconX />
    </Button>
  </Flex>
</template>

<style scoped>
.modal-header {
  margin-bottom: 14px;
}

.modal-header-lead {
  gap: 6px;
}

.modal-header-title {
  margin: 0;
  font-size: var(--fs-title-sm);
}

.modal-header.flushed {
  margin: 0;
  padding: 13px 18px;
  border-bottom: 1px solid var(--border);
}
</style>
