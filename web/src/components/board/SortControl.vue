<script setup>
import { computed } from 'vue'
import IconArrowUpDown from '@/components/icons/IconArrowUpDown.vue'
import IconChevronDown from '@/components/icons/IconChevronDown.vue'
import DropMenu from '@/components/controls/DropMenu.vue'
import { useBoardView } from '@/composables/useBoardView.js'

const SORTS = [
  { key: 'manual', label: 'Manual order' },
  { key: 'priority', label: 'Priority' },
  { key: 'code', label: 'Code' },
  { key: 'updated', label: 'Recently updated' },
]

const { sort } = useBoardView()

const items = computed(() => SORTS.map((s) => ({ ...s, checked: sort.field === s.key })))
const current = computed(() => SORTS.find((s) => s.key === sort.field)?.label ?? SORTS[0].label)

function pick(key) {
  sort.field = key
}
</script>

<template>
  <DropMenu :items="items" role="menuitemradio" :keep-open="false" @pick="pick">
    <template #trigger="{ open, toggle }">
      <button class="btn ghost sm dk-sort" type="button" aria-haspopup="menu" :aria-expanded="open" @click="toggle">
        <IconArrowUpDown class="s16" />
        <span class="dk-sort-lbl">{{ current }}</span>
        <IconChevronDown class="s14" />
      </button>
    </template>
  </DropMenu>
</template>
