<script setup>
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import IconX from '@/components/icons/IconX.vue';
import { useModal } from '@/composables/useModal.js';

/**
 * The header row of a `Modal`: its title, anything in the slot, and the close button. `Modal` draws it for its
 * `title`; a dialog with its own heading row puts one in the default slot.
 */
const props = defineProps({
  /** The heading text, which the dialog names itself by. */
  title: { type: String, default: '' },
});
const { close, closable, autofocusClose, flush, titleId } = useModal();
</script>

<template>
  <Flex align="center" justify="space-between" gap="default" :class="['modal-header', { 'modal-header-flush': flush }]">
    <h2 v-if="props.title" :id="titleId" class="modal-header-title">{{ props.title }}</h2>
    <slot />
    <Button v-if="closable" v-autofocus="autofocusClose" icon aria-label="Close" @click="close()">
      <IconX />
    </Button>
  </Flex>
</template>

<style scoped>
.modal-header {
  margin-bottom: 14px;
}

.modal-header-title {
  margin: 0;
  font-size: var(--fs-title-sm);
}

.modal-header.modal-header-flush {
  margin: 0;
  padding: 13px 18px;
  border-bottom: 1px solid var(--border);
}
</style>
