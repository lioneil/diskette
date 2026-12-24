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
    :aria-expanded="shown"
    aria-controls="side"
    aria-label="Toggle sidebar"
    icon
    size="x-small"
    title="Toggle sidebar ([)"
    @click="toggle()"
  >
    <IconPanelLeft />
  </Button>
</template>
