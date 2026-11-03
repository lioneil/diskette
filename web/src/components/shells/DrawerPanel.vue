<script setup>
import ResizeHandle from '@/components/controls/ResizeHandle.vue';

/**
 * A drawer: a Gesso dock panel with a resize handle on its left edge for its own width and, when margin is given, one
 * on its right edge for the reading margin beside it. The ticket drawer and the document drawer both render through
 * it; the slot holds the drawer's content.
 *
 * @typedef {Object} Props
 * @property {string} [tag='div'] - The element the panel renders as.
 * @property {import('@/composables/useDrawerStack.js').StackPanel} panel - The width the left handle sets.
 * @property {string} label - The left handle's accessible name.
 * @property {import('@/composables/useDrawerStack.js').StackPanel|null} [margin=null] - The reading margin the right
 *   handle sets; null leaves the right edge without a handle.
 * @property {boolean} [handles=true] - Whether the handles show; false while the panel covers the ticket drawer or is
 *   covered by the document drawer.
 */

/** @type {Props} */
defineProps({
  tag: { type: String, default: 'div' },
  panel: { type: Object, required: true },
  label: { type: String, required: true },
  margin: { type: Object, default: null },
  handles: { type: Boolean, default: true },
});
</script>

<template>
  <component :is="tag" class="dock-panel">
    <template v-if="handles">
      <ResizeHandle
        :label="label"
        :value="panel.width.value"
        :min="panel.min"
        :max="panel.max.value"
        :active="panel.isDragging.value"
        @pointerdown="panel.onDown"
        @pointermove="panel.onMove"
        @pointerup="panel.onUp"
        @pointercancel="panel.onUp"
        @dblclick="panel.reset()"
        @keydown="panel.onResizeKey"
      />
      <ResizeHandle
        v-if="margin"
        edge="right"
        label="Resize the reading margin"
        :value="margin.width.value"
        :min="margin.min"
        :max="margin.max.value"
        :active="margin.isDragging.value"
        @pointerdown="margin.onDown"
        @pointermove="margin.onMove"
        @pointerup="margin.onUp"
        @pointercancel="margin.onUp"
        @dblclick="margin.reset()"
        @keydown="margin.onResizeKey"
      />
    </template>
    <slot />
  </component>
</template>
