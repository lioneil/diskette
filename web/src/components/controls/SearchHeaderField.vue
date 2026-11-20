<script setup>
import { useTemplateRef } from 'vue';
import SearchInput from './SearchInput.vue';
import { useSearchHeaderField } from '@/composables/useSearchHeaderField.js';

/**
 * The full-width field of a search header: a plain large search input that always shows its clear button. Escape,
 * the clear button on an empty field, and focus leaving an empty field ask the header to close.
 */
const props = defineProps({
  /** The input's accessible name. */
  label: { type: String, required: true },
  /** Text shown while the input is empty. */
  placeholder: { type: String, default: '' },
});
/**
 * @type {{ (e: 'close', focusButton: boolean): void }}
 */
const emit = defineEmits(['close']);
const model = defineModel({ type: String, default: '' });

const input = useTemplateRef('input');
const { onKeydown, onClear, onFocusout, focus, magnifier } = useSearchHeaderField(model, input, (focusButton) =>
  emit('close', focusButton),
);

defineExpose({ focus, magnifier });
</script>

<template>
  <SearchInput
    ref="input"
    v-model="model"
    class="search-header-field"
    :label="props.label"
    :placeholder="props.placeholder"
    size="large"
    variant="plain"
    clearable
    persistent-clear
    :shortcut="false"
    @keydown="onKeydown"
    @click:clear="onClear"
    @focusout="onFocusout"
  />
</template>

<style scoped>
/* The input and the clear button fade in after the magnifier has started to fly, none under reduced motion. */
.search-header-field :deep(input),
.search-header-field :deep(button) {
  animation: search-header-field-fade-in var(--dur) var(--ease) 120ms backwards;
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
  }
}
</style>
