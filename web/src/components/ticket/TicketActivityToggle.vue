<script setup>
import Button from '@/components/controls/Button.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import { useDrawerCollapse } from '@/composables/useDrawerCollapse.js';
import { useTicketActivity } from '@/composables/useTicketActivity.js';

// The arrow beside the Comments and History tabs, which collapses and expands the panel of the chosen tab.
const { isCollapsed, toggle } = useDrawerCollapse();
const { tab } = useTicketActivity();
</script>

<template>
  <Button
    :aria-controls="`drawer-section-${tab}`"
    :aria-expanded="!isCollapsed('comments')"
    aria-label="Comments and history"
    class="ticket-activity-toggle"
    unstyled
    @click="toggle('comments')"
  >
    <IconChevronDown class="ticket-activity-toggle-chevron" size="small" />
  </Button>
</template>

<style scoped>
/* The arrow is in the drawer body's left padding, where the other sections have theirs, so the tabs line up with the
   content */
.ticket-activity-toggle {
  position: absolute;
  top: 50%;
  left: -20px;
  translate: 0 -50%;
  display: grid;
  place-items: center;
  width: 20px;
  height: 26px;
  padding: 0 0 0 var(--space-0-5);
  border: 0;
  border-radius: var(--radius-control);
  background: none;
  color: var(--text-dim);
  cursor: pointer;
}
.ticket-activity-toggle:hover {
  background: var(--hover);
}
.ticket-activity-toggle:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  /* Drawn inside the button, which ends where the first tab's text starts */
  outline-offset: calc(-1 * var(--focus-width));
  background: var(--hover);
}
.ticket-activity-toggle-chevron {
  transition: transform var(--dur) var(--ease);
}
.ticket-activity-toggle[aria-expanded='false'] .ticket-activity-toggle-chevron {
  transform: rotate(-90deg);
}
@media (max-width: 760px) {
  .ticket-activity-toggle {
    left: -18px;
    width: 18px;
    min-height: 28px;
  }
}
</style>
