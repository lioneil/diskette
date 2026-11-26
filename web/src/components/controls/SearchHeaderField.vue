<script setup>
import { useTemplateRef } from 'vue';
import Flex from '@/components/containers/Flex.vue';
import SearchInput from './SearchInput.vue';
import { useSearchHeaderField } from '@/composables/useSearchHeaderField.js';
import { useSplitAttrs } from '@/composables/useSplitAttrs.js';

/**
 * The full-width field of a search header: a plain large search input that always shows its clear button. Escape,
 * the clear button on an empty field, and focus leaving an empty field ask the header to close. The class and style
 * go to the root, and other attributes go to the search input: a caller names the input with `aria-label`.
 */
const props = defineProps({
  /** Text shown while the input is empty. */
  placeholder: { type: String, default: '' },
  /** Whether the header is closing: the input and the clear button fade out while the magnifier flies back. */
  closing: { type: Boolean, default: false },
});
/**
 * @type {{ (e: 'close', focusButton: boolean): void }}
 */
const emit = defineEmits(['close']);
const model = defineModel({ type: String, default: '' });
defineOptions({ inheritAttrs: false });

const { rootAttrs, elementAttrs } = useSplitAttrs();
const input = useTemplateRef('input');
const { onKeydown, onClear, onFocusout, focus, hasFocus, magnifier } = useSearchHeaderField(
  model,
  input,
  (focusButton) => emit('close', focusButton),
);

defineExpose({ focus, hasFocus, magnifier });
</script>

<template>
  <Flex
    v-bind="rootAttrs"
    align="center"
    gap="none"
    :class="['search-header-field', { 'search-header-field-closing': props.closing }]"
    @keydown="onKeydown"
    @focusout="onFocusout"
  >
    <SearchInput
      ref="input"
      v-model="model"
      v-bind="elementAttrs"
      :placeholder="props.placeholder"
      size="large"
      variant="plain"
      clearable
      persistent-clear
      :shortcut="false"
      @click:clear="onClear"
    />
  </Flex>
</template>

<style scoped>
/* The fades belong to the header's open and closing states, and the input and the clear button are parts that
   SearchInput draws, so they are styled from here by element. The field's text and clear button fade in after the
   magnifier has started to fly and out while it flies back; none of it under reduced motion. */
.search-header-field :deep(input),
.search-header-field :deep(button) {
  animation: search-header-field-fade-in var(--dur) var(--ease) 120ms backwards;
  transition: opacity var(--dur-instant) var(--ease);
}

.search-header-field-closing :deep(input),
.search-header-field-closing :deep(button) {
  animation: none;
  opacity: 0;
}

@keyframes search-header-field-fade-in {
  from {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .search-header-field :deep(input),
  .search-header-field :deep(button) {
    animation: none;
    transition: none;
  }
}
</style>
