<script setup>
import Flex from '@/components/containers/Flex.vue';
import SectionLabel from '@/components/display/SectionLabel.vue';
import StatusDot from '@/components/feedback/StatusDot.vue';
import NavRow from '@/components/sidebar/NavRow.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useColumnNavigation } from '@/composables/useColumnNavigation.js';

/**
 * The sidebar's Columns section: a label over one row per column the board shows, with its ticket count. A row
 * collapses every other lane so its column stands alone. On the board, a row whose column already stands alone opens
 * every lane again.
 */
const { columnDot, columnTitle } = useBoard();
const { columns, countOf, isolated, isOpeningAll, goTo } = useColumnNavigation();
</script>

<template>
  <Flex direction="column" gap="x-small">
    <SectionLabel class="sidebar-columns-section-label">Columns</SectionLabel>
    <Flex tag="nav" direction="column" gap="x-small" aria-label="Columns">
      <NavRow
        v-for="c in columns"
        :key="c.name"
        href="#"
        :active="isolated(c.name)"
        :count="countOf(c.name)"
        :title="isOpeningAll(c.name) ? 'Show every column' : `Show only ${columnTitle(c.name)}`"
        @click.prevent="goTo(c.name)"
      >
        <template #icon><StatusDot class="sidebar-columns-status-dot" :bg-color="columnDot(c.name)" /></template>
        {{ columnTitle(c.name) }}
      </NavRow>
    </Flex>
  </Flex>
</template>

<style scoped>
.sidebar-columns-section-label {
  padding: 16px 10px 4px;
}

.sidebar-columns-status-dot {
  margin: 0 4px;
}
</style>
