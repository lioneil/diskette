<script setup>
import FilterPopover from '@/components/board/FilterPopover.vue';
import { useEpicFilter } from '@/composables/useEpicFilter.js';
import { makeDisabledProps } from '@/props/makeDisabledProps.js';

/**
 * The Epic filter menu of a page header: the project's epics, a chosen code no epic has any more, and No epic, with a
 * search field and Select all. The model is the list of chosen epic codes, which may hold the No epic value. `disabled`
 * disables the button, and the menu cannot open.
 */
defineProps({
  ...makeDisabledProps(),
});
const model = defineModel({ type: /** @type {import('vue').PropType<string[]>} */ (Array), required: true });

const { menu } = useEpicFilter(model);
</script>

<template>
  <FilterPopover
    v-model="model"
    :text="menu.label"
    :options="menu.options"
    searchable
    search-aria-label="Search epics"
    :no-data-text="menu.noDataText"
    :disabled="disabled"
  />
</template>
