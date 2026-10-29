<script setup>
import IconX from '@/components/icons/IconX.vue'
import Button from '@/components/controls/Button.vue'
import SearchInput from '@/components/controls/SearchInput.vue'
import FilterPopover from './FilterPopover.vue'
import SortControl from './SortControl.vue'
import { useBoardFilters } from '@/composables/useBoardFilters.js'
import { useBoardView } from '@/composables/useBoardView.js'

const { text, filters } = useBoardView()
const { menus, anyMenuFilter, count, clear } = useBoardFilters()
</script>

<template>
  <header class="dk-head">
    <h1>Board</h1>
    <span class="dk-head-count" aria-live="polite">{{ count }}</span>
    <div class="dk-tools" role="toolbar" aria-label="Filter and sort">
      <SearchInput v-model="text" />
      <div class="dk-filterbar">
        <div class="dk-filters">
          <FilterPopover v-for="m in menus" :key="m.key" v-model="filters[m.key]" :label="m.label" :options="m.options" />
        </div>
        <Button v-if="anyMenuFilter" class="dk-clear" @click="clear">
          <IconX class="s16" /> Clear
        </Button>
        <span class="vsep" aria-hidden="true"></span>
        <SortControl />
      </div>
    </div>
  </header>
</template>
