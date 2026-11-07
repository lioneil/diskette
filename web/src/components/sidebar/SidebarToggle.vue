<script setup>
import Button from '@/components/controls/Button.vue';
import IconPanelLeft from '@/components/icons/IconPanelLeft.vue';
import { useSidebar } from '@/composables/useSidebar.js';

/**
 * The button that shows or hides the sidebar.
 */

const { shown, toggle } = useSidebar();
</script>

<template>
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
</template>
