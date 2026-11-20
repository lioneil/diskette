<script setup>
import { shallowRef, useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import SearchHeaderButton from '@/components/controls/SearchHeaderButton.vue';
import SearchHeaderField from '@/components/controls/SearchHeaderField.vue';
import { useSearchHeader } from '@/composables/useSearchHeader.js';
import { useSearchShortcut } from '@/composables/useSearchShortcut.js';

/**
 * A header that shows its own content, a magnifier button and an `append` slot, and turns into a full-width search
 * field when the button, or "/" when `shortcut` is "/", is pressed. A host binds any other key through `open()`. The
 * field closes on Escape, on its clear button when empty, and when focus leaves it empty; a query keeps it open.
 */
const props = defineProps({
  /** The accessible name of the button and the field. */
  label: { type: String, required: true },
  /** Text shown while the field is empty; the label when empty. */
  placeholder: { type: String, default: '' },
  /** The key that opens the field, shown in the button's tooltip. Only "/" is bound here. */
  shortcut: { type: String, default: null },
  /** Lets the closed face wrap onto further lines. */
  wrap: { type: Boolean, default: false },
});
const model = defineModel({ type: String, default: '' });

const button = useTemplateRef('button');
const field = useTemplateRef('field');
const { isOpen, open, close } = useSearchHeader(model, button, field);
useSearchShortcut(shallowRef({ focus: open }), () => props.shortcut === '/');

defineExpose({ open });
</script>

<template>
  <Flex align="center" gap="none" class="search-header">
    <Flex v-show="!isOpen" align="center" gap="default" :wrap="props.wrap" class="search-header-closed">
      <slot />
      <Block class="search-header-spacer" />
      <SearchHeaderButton ref="button" :label="props.label" :shortcut="props.shortcut" @click="open" />
      <slot name="append" />
    </Flex>
    <SearchHeaderField
      v-if="isOpen"
      ref="field"
      v-model="model"
      :label="props.label"
      :placeholder="props.placeholder || props.label"
      @close="close"
    />
  </Flex>
</template>

<style scoped>
.search-header {
  flex: 1 1 auto;
  min-width: 0;
}

.search-header-closed {
  flex: 1 1 auto;
  min-width: 0;
}

.search-header-spacer {
  flex: 1 1 0;
  min-width: 0;
}
</style>
