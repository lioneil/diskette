<script setup>
import { useTemplateRef } from 'vue'
import IconSearch from '@/components/icons/IconSearch.vue'
import { useSearchShortcut } from '@/composables/useSearchShortcut.js'

// A search field. The board's filter binds "/" to it; the palette turns that off and passes its own
// attributes, which go to the input, and its own icons through the prefix slot.
const props = defineProps({
  placeholder: { type: String, default: 'Filter by code or title' },
  label: { type: String, default: 'Filter by code or title' },
  shortcut: { type: Boolean, default: true },
  // Focuses the field when it mounts, with the caret at the end of its text.
  focus: { type: Boolean, default: false },
})
const model = defineModel({ type: String, default: '' })
defineOptions({ inheritAttrs: false })

const input = useTemplateRef('input')
useSearchShortcut(input, () => props.shortcut)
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
