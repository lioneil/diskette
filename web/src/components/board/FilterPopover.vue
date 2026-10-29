<script setup>
import { computed } from 'vue'
import IconChevronDown from '@/components/icons/IconChevronDown.vue'
import DropMenu from '@/components/controls/DropMenu.vue'

// One filter menu. options are { value, label, handle?, nobody? }; the selection is a list of values.
const props = defineProps({
  label: { type: String, required: true },
  options: { type: Array, required: true },
  modelValue: { type: Array, required: true },
})
const emit = defineEmits(['update:modelValue'])

const items = computed(() =>
  props.options.map((o) => ({
    key: o.value,
    label: o.label,
    handle: o.handle,
    nobody: o.nobody,
    checked: props.modelValue.includes(o.value),
  })),
)

function toggle(value) {
  const next = props.modelValue.includes(value)
    ? props.modelValue.filter((v) => v !== value)
    : [...props.modelValue, value]
  emit('update:modelValue', next)
}
</script>

<template>
  <DropMenu :items="items" @pick="toggle">
    <template #trigger="{ open, toggle: onToggle }">
      <button
        :class="['btn', 'ghost', 'sm', 'dk-fbtn', { on: modelValue.length }]"
        type="button"
        aria-haspopup="menu"
        :aria-expanded="open"
        @click="onToggle"
      >
        {{ label }}
        <span v-if="modelValue.length" class="badge soft">{{ modelValue.length }}</span>
        <IconChevronDown class="s14" />
      </button>
    </template>
  </DropMenu>
</template>
