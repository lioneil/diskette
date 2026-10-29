<script setup>
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useTicketLinks } from '@/composables/useTicketLinks.js';

// The tickets this one is linked to, grouped by how they are linked. The type and column come from
// the board's list when that ticket is on it.
const props = defineProps({ links: { type: Array, required: true } });

const { columnDot, columnTitle } = useBoard();
const { groups } = useTicketLinks(() => props.links);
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
          <span class="status-dot" :style="{ '--dot': columnDot(l.column) }" aria-hidden="true"></span
          >{{ columnTitle(l.column) }}
        </span>
      </router-link>
    </div>
  </div>
</template>

<style scoped>
.dk-links {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.dk-links-kind {
  margin: 0 0 4px;
  font-size: var(--fs-sm);
  color: var(--text-dim);
}
.dk-link {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  margin: 0 -8px;
  border-radius: var(--radius-control);
  color: var(--text);
  text-decoration: none;
  font-size: var(--fs-md);
  min-width: 0;
}
.dk-link:hover {
  background: var(--hover);
}
.dk-link .code {
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}
.dk-link .t {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dk-link .col {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--fs-xs);
  color: var(--text-dim);
  flex-shrink: 0;
}
</style>
