<script setup>
import { useTemplateRef } from 'vue';
import IconSearch from '@/components/icons/IconSearch.vue';
import { useSearchShortcut } from '@/composables/useSearchShortcut.js';

// A search field. The board's filter binds "/" to it; the palette turns that off and passes its own
// attributes, which go to the input, and its own icons through the prefix slot.
const props = defineProps({
  placeholder: { type: String, default: 'Filter by code or title' },
  label: { type: String, default: 'Filter by code or title' },
  shortcut: { type: Boolean, default: true },
  // Focuses the field when it mounts, with the caret at the end of its text.
  focus: { type: Boolean, default: false },
});
const model = defineModel({ type: String, default: '' });
defineOptions({ inheritAttrs: false });

const input = useTemplateRef('input');
useSearchShortcut(input, () => props.shortcut);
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
    />
    <span v-if="shortcut" class="kbd" aria-hidden="true">/</span>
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
  /* 16px stops phones from zooming into a focused field */
  .dk-filter-text.field-text input {
    font-size: 16px;
  }
}
</style>
