<script setup>
import { computed } from 'vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import Button from '@/components/controls/Button.vue';
import DropMenu from '@/components/controls/DropMenu.vue';
import { useBoardFilters } from '@/composables/useBoardFilters.js';

// One filter menu. options are { value, label, handle?, nobody? }; the selection is a list of values.
const props = defineProps({
  label: { type: String, required: true },
  options: { type: Array, required: true },
  modelValue: { type: Array, required: true },
});
const emit = defineEmits(['update:modelValue']);

const { nextValues, menuItems } = useBoardFilters();

const items = computed(() => menuItems(props.options, props.modelValue));
</script>

<template>
  <DropMenu :items="items" @pick="emit('update:modelValue', nextValues(modelValue, $event))">
    <template #trigger="{ open, toggle: onToggle }">
      <Button
        :class="['dk-fbtn', { on: modelValue.length }]"
        aria-haspopup="menu"
        :aria-expanded="open"
        @click="onToggle"
      >
        {{ label }}
        <span v-if="modelValue.length" class="badge soft">{{ modelValue.length }}</span>
        <IconChevronDown class="s14" />
      </Button>
    </template>
  </DropMenu>
</template>

<style scoped>
.dk-fbtn .badge {
  margin-left: -2px;
}
.dk-fbtn[aria-expanded='true'] {
  background: var(--hover);
  color: var(--text);
}
.dk-fbtn.on {
  color: var(--text);
}
</style>
