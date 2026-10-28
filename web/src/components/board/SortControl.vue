<script setup>
import { computed } from 'vue'
import Icon from '../icons/Icon.vue'
import DropMenu from '../controls/DropMenu.vue'
import { useBoardView } from '../../composables/useBoardView.js'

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
  sort.dir = 'asc'
}
</script>

<template>
  <DropMenu :items="items" role="menuitemradio" :keep-open="false" @pick="pick">
    <template #trigger="{ open, toggle }">
      <button class="btn ghost sm dk-sort" type="button" aria-haspopup="menu" :aria-expanded="open" @click="toggle">
        <Icon class="s16" name="arrow-up-down" />
        <span class="dk-sort-lbl">{{ current }}</span>
        <Icon class="s14" name="chevron-down" />
      </button>
    </template>
  </DropMenu>
</template>
