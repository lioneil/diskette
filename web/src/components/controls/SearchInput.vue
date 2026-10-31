<script setup>
import { useTemplateRef } from 'vue';
import IconSearch from '@/components/icons/IconSearch.vue';
import IconX from '@/components/icons/IconX.vue';
import Button from './Button.vue';
import { useSearchInput } from '@/composables/useSearchInput.js';
import { useSearchShortcut } from '@/composables/useSearchShortcut.js';

// A search field. The board's filter binds "/" to it; the palette turns that off and passes its own
// attributes, which go to the input, and its own icons through the prefix slot.
const props = defineProps({
  placeholder: { type: String, default: 'Filter by code or title' },
  label: { type: String, default: 'Filter by code or title' },
  shortcut: { type: Boolean, default: true },
  // Focuses the field when it mounts, with the caret at the end of its text.
  focus: { type: Boolean, default: false },
  /** Shows a clear button in place of the "/" hint while the field holds text, and lets Escape clear it. */
  clearable: { type: Boolean, default: false },
});
const model = defineModel({ type: String, default: '' });
defineOptions({ inheritAttrs: false });

const input = useTemplateRef('input');
useSearchShortcut(input, () => props.shortcut);
const { clear, onKeydown } = useSearchInput(model, input, () => props.clearable);
</script>

<template>
  <span :class="['field-text', { 'sm dk-filter-text': shortcut }]">
    <slot name="prefix"><IconSearch /></slot>
    <input
      ref="input"
      v-model="model"
      v-autofocus="focus"
      :placeholder="placeholder"
      :aria-label="label"
      autocomplete="off"
      v-bind="$attrs"
      @keydown="onKeydown"
    />
    <Button
      v-if="clearable && model"
      icon-only
      size="xs"
      class="dk-search-clear"
      title="Clear search"
      aria-label="Clear search"
      @click="clear"
    >
      <IconX />
    </Button>
    <span v-else-if="shortcut" class="kbd" aria-hidden="true">/</span>
  </span>
</template>

<style scoped>
.dk-filter-text.field-text {
  flex: 0 1 240px;
  min-width: 120px;
  background: var(--surface);
}
.dk-filter-text .kbd {
  height: 18px;
  min-width: 18px;
  padding: 0 5px;
  font-size: 11px;
  color: var(--text-dim);
}
/* The clear button takes the "/" hint's slot, the same 18px square, so the field keeps its width as text comes and goes. */
.dk-search-clear.btn {
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  padding: 0;
  border-radius: var(--radius-xs);
}
.dk-search-clear :deep(svg) {
  width: 14px;
  height: 14px;
}

/* When the main area is narrow: title and filter field, then the menus */
@container dk-main (max-width: 940px) {
  .dk-filter-text.field-text {
    flex: 1 1 160px;
    width: auto;
    margin-left: 6px;
  }
}

@media (max-width: 760px) {
  .dk-filter-text .kbd {
    display: none;
  }
  /* A finger needs more than 18px to hit. */
  .dk-search-clear.btn {
    width: 28px;
    height: 28px;
    margin-right: -5px;
  }
  /* 16px stops phones from zooming into a focused field */
  .dk-filter-text.field-text input {
    font-size: 16px;
  }
}
</style>
