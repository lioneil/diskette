<script setup>
import IconArrowUpDown from '@/components/icons/IconArrowUpDown.vue'
import IconChevronDown from '@/components/icons/IconChevronDown.vue'
import DropMenu from '@/components/controls/DropMenu.vue'
import { useBoardFilters } from '@/composables/useBoardFilters.js'

const { sortItems, sortLabel, pickSort } = useBoardFilters()
</script>

<template>
  <DropMenu :items="sortItems" role="menuitemradio" :keep-open="false" @pick="pickSort">
    <template #trigger="{ open, toggle }">
      <button class="btn ghost sm dk-sort" type="button" aria-haspopup="menu" :aria-expanded="open" @click="toggle">
        <IconArrowUpDown class="s16" />
        <span class="dk-sort-lbl">{{ sortLabel }}</span>
        <IconChevronDown class="s14" />
      </button>
    </template>
  </DropMenu>
</template>
