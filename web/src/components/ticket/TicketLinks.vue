<script setup>
import { computed } from 'vue'
import TypeGlyph from '@/components/ticket/TypeGlyph.vue'
import { useBoard } from '@/composables/useBoard.js'
import { columnDot, columnTitle } from '@/lib/columns.js'

// The tickets this one is linked to, grouped by how they are linked. The type and column come from
// the board's list when that ticket is on it.
const props = defineProps({ links: { type: Array, required: true } })

const KINDS = [
  ['blocks', 'Blocks'],
  ['blocked-by', 'Blocked by'],
  ['relates', 'Relates to'],
  ['duplicates', 'Duplicates'],
  ['duplicated-by', 'Duplicated by'],
]

const { tickets } = useBoard()

const groups = computed(() =>
  KINDS.map(([kind, label]) => ({
    kind,
    label,
    items: props.links
      .filter((l) => l.kind === kind)
      .map((l) => {
        const known = tickets.value.find((t) => t.code === l.code)
        return { code: l.code, title: l.title || known?.title || '', type: known?.type, column: known?.column }
      }),
  })).filter((g) => g.items.length),
)
</script>

<template>
  <div class="dk-links">
    <div v-for="g in groups" :key="g.kind">
      <p class="dk-links-kind">{{ g.label }}</p>
      <router-link v-for="l in g.items" :key="l.code" :to="`/board/${l.code}`" class="dk-link">
        <TypeGlyph v-if="l.type" :type="l.type" />
        <span class="code">{{ l.code }}</span>
        <span class="t">{{ l.title }}</span>
        <span v-if="l.column" class="col">
          <span class="status-dot" :style="{ '--dot': columnDot(l.column) }" aria-hidden="true"></span>{{ columnTitle(l.column) }}
        </span>
      </router-link>
    </div>
  </div>
</template>
