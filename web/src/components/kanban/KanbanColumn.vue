<script setup>
import { computed } from 'vue'
import Icon from '../icons/Icon.vue'
import KanbanCard from './KanbanCard.vue'

const props = defineProps({
  column: { type: Object, required: true },
  collapsed: { type: Boolean, default: false },
  filtering: { type: Boolean, default: false },
})
defineEmits(['toggle'])

// Known columns get their own dot; any other column is neutral.
const DOTS = {
  backlog: 'var(--secondary)',
  todo: 'var(--info)',
  'in-progress': 'var(--accent)',
  review: 'var(--warning)',
  done: 'var(--success)',
}

const title = computed(() => {
  const words = props.column.name.replace(/-/g, ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
})
</script>

<template>
  <section :class="['kcol', { collapsed }]" :id="`col-${column.name}`" :aria-label="title">
    <div class="kcol-head">
      <span class="status-dot" :style="{ '--dot': DOTS[column.name] || 'var(--secondary)' }" aria-hidden="true"></span>
      <h4>{{ title }}</h4>
      <span class="wip">{{ column.tickets.length }}</span>
      <button
        class="btn ghost icon-only xs"
        type="button"
        :aria-expanded="!collapsed"
        :aria-label="`${collapsed ? 'Expand' : 'Collapse'} ${title}`"
        @click="$emit('toggle', column.name)"
      >
        <Icon name="chevrons-left-right" />
      </button>
    </div>
    <div class="kcol-body" role="list">
      <KanbanCard v-for="t in column.tickets" :key="t.code" :ticket="t" :resolved="column.resolved" />
      <div v-if="!column.tickets.length" class="kcol-empty">
        {{ filtering ? 'No tickets match the filters.' : 'Nothing here.' }}
      </div>
    </div>
  </section>
</template>
