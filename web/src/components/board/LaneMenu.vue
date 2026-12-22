<script setup>
/**
 * A lane's menu and the button that opens it. A collapsed lane draws no button, and its menu still opens through
 * `show`.
 */
import { computed, useTemplateRef } from 'vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import OverflowButton from '@/components/controls/OverflowButton.vue';
import { useLaneMenu } from '@/composables/useLaneMenu.js';

const props = defineProps({
  /** The lane's column name. */
  name: { type: String, required: true },
  /** The lane's shown title. */
  title: { type: String, required: true },
  /** Whether the lane is folded into a narrow rail. */
  collapsed: { type: Boolean, default: false },
});

const { items, pick } = useLaneMenu(
  () => props.name,
  () => props.title,
);
const menu = useTemplateRef('menu');
const more = useTemplateRef('more');
const show = computed(() => menu.value?.show);
const button = computed(() => more.value?.$el ?? null);
defineExpose({ show, button });
</script>

<template>
  <DropMenu
    ref="menu"
    :items="items"
    role="menuitem"
    :keep-open="false"
    :aria-label="`Lane actions for ${title}`"
    @pick="pick"
  >
    <template #trigger="{ open, toggle }">
      <OverflowButton
        v-if="!collapsed"
        ref="more"
        size="x-small"
        :aria-label="`Lane actions for ${title}`"
        title="Lane actions"
        data-lane-actions
        :expanded="open"
        @click="toggle"
      />
    </template>
  </DropMenu>
</template>
