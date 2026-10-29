<script setup>
import { computed } from 'vue'
import IconChevronsLeftRight from '@/components/icons/IconChevronsLeftRight.vue'
import KanbanCard from './KanbanCard.vue'
import { columnDot, columnTitle } from '../../lib/columns.js'

const props = defineProps({
  column: { type: Object, required: true },
  collapsed: { type: Boolean, default: false },
  filtering: { type: Boolean, default: false },
})
defineEmits(['toggle'])

const title = computed(() => columnTitle(props.column.name))
</script>

<template>
  <section :class="['kcol', { collapsed }]" :id="`col-${column.name}`" :aria-label="title">
    <div class="kcol-head">
      <span class="status-dot" :style="{ '--dot': columnDot(column.name) }" aria-hidden="true"></span>
      <h4>{{ title }}</h4>
      <span class="wip">{{ column.tickets.length }}</span>
      <button
        class="btn ghost icon-only xs"
        type="button"
        :aria-expanded="!collapsed"
        :aria-label="`${collapsed ? 'Expand' : 'Collapse'} ${title}`"
        @click="$emit('toggle', column.name)"
      >
        <IconChevronsLeftRight />
      </button>
    </div>
    <div class="kcol-body" role="list">
      <KanbanCard v-for="t in column.tickets" :key="t.code" :ticket="t" />
      <div v-if="!column.tickets.length" class="kcol-empty">
        {{ filtering ? 'No tickets match the filters.' : 'Nothing here.' }}
      </div>
    </div>
  </section>
</template>
