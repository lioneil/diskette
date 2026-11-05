<script setup>
import Button from '@/components/controls/Button.vue';
import IconPanelLeft from '@/components/icons/IconPanelLeft.vue';
import ReadOnlyBadge from '@/components/shells/ReadOnlyBadge.vue';
import SprintChip from '@/components/shells/SprintChip.vue';
import LiveStatus from '@/components/shells/LiveStatus.vue';
import Badge from '@/components/controls/Badge.vue';
import { useMeta } from '@/composables/useMeta.js';
import { useSidebar } from '@/composables/useSidebar.js';

/**
 * The top bar: the sidebar toggle and brand at the start, the read-only badge, the sprint chip and the live status at the end. The search
 * slot fills the middle column and the actions slot ends the end cluster, so the layout chooses what they hold.
 */

const { meta } = useMeta();
const { shown, toggle } = useSidebar();
</script>

<template>
  <header class="dk-bar">
    <div class="dk-bar-start">
      <Button
        icon
        size="x-small"
        aria-label="Toggle sidebar"
        aria-controls="side"
        :aria-expanded="shown"
        title="Toggle sidebar ([)"
        @click="toggle()"
      >
        <IconPanelLeft />
      </Button>
      <router-link v-if="meta" class="dk-brand" to="/board" :aria-label="`${meta.name} board, key ${meta.key}`">
        <b>{{ meta.name }}</b
        ><Badge title="Ticket key">{{ meta.key }}</Badge>
      </router-link>
    </div>
    <slot name="search" />
    <div class="dk-bar-end">
      <ReadOnlyBadge />
      <SprintChip />
      <LiveStatus />
      <slot name="actions" />
    </div>
  </header>
</template>

<style scoped>
.dk-bar {
  flex-shrink: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  height: 48px;
  padding: 0 10px;
  background: var(--sidebar);
  border-bottom: 1px solid var(--border);
  position: relative;
  z-index: var(--z-sticky);
}
.dk-bar-start,
.dk-bar-end {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}
.dk-bar-end {
  grid-column: 3;
  justify-content: flex-end;
}
.dk-brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-left: 6px;
  color: var(--heading);
  text-decoration: none;
  min-width: 0;
}
.dk-brand b {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-family: var(--font-serif);
  font-size: var(--fs-title-sm);
  font-weight: 600;
  letter-spacing: -0.01em;
}

@media (max-width: 760px) {
  .dk-bar {
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: 6px;
    padding: 0 6px;
  }
  .dk-brand {
    display: none;
  }
}
</style>
