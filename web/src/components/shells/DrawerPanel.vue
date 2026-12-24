<script setup>
import Sheet from '@/components/containers/Sheet.vue';
import ResizeHandle from '@/components/controls/ResizeHandle.vue';
import { makeTagProps } from '@/props/makeTagProps.js';

/**
 * A drawer: a surface with a resize handle on its left edge for its own width and, when margin is given, one
 * on its right edge for the reading margin beside it. The ticket drawer and the document drawer both render through
 * it; the slot holds the drawer's content.
 */
defineProps({
  ...makeTagProps(),
  /** The width the left handle sets. */
  panel: { type: Object, required: true },
  /** The accessible name of the left resize handle. */
  handleAriaLabel: { type: String, required: true },
  /** The reading margin the right handle sets; null leaves the right edge without a handle. */
  margin: { type: Object, default: null },
  /** Whether the handles show; false while the panel covers the ticket drawer or is covered by the document drawer. */
  handles: { type: Boolean, default: true },
  /** The edge the panel's border draws on: `s` for a side drawer, `t` for a sheet that rises from the bottom. */
  border: { type: /** @type {import('vue').PropType<'s' | 't'>} */ (String), default: 's' },
});
</script>

<template>
  <Sheet :border="border" :tag="tag" bg-color="surface" class="drawer-panel">
    <template v-if="handles">
      <ResizeHandle
        :active="panel.isDragging.value"
        :aria-label="handleAriaLabel"
        :max="panel.max.value"
        :min="panel.min"
        :value="panel.width.value"
        class="drawer-panel-handle"
        @dblclick="panel.reset()"
        @keydown="panel.onResizeKey"
        @pointercancel="panel.onUp"
        @pointerdown="panel.onDown"
        @pointermove="panel.onMove"
        @pointerup="panel.onUp"
      />
      <ResizeHandle
        v-if="margin"
        :active="margin.isDragging.value"
        :max="margin.max.value"
        :min="margin.min"
        :value="margin.width.value"
        aria-label="Resize the reading margin"
        class="drawer-panel-handle"
        edge="right"
        @dblclick="margin.reset()"
        @keydown="margin.onResizeKey"
        @pointercancel="margin.onUp"
        @pointerdown="margin.onDown"
        @pointermove="margin.onMove"
        @pointerup="margin.onUp"
      />
    </template>
    <slot />
  </Sheet>
</template>

<style scoped>
:where(.drawer-panel) {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  width: 300px;
  min-height: 0;
}
.drawer-panel-handle {
  visibility: var(--drawer-panel-handles-visibility, visible);
}
</style>
