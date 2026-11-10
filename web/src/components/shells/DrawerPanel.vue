<script setup>
import Sheet from '@/components/containers/Sheet.vue';
import ResizeHandle from '@/components/controls/ResizeHandle.vue';

/**
 * A drawer: a surface with a resize handle on its left edge for its own width and, when margin is given, one
 * on its right edge for the reading margin beside it. The ticket drawer and the document drawer both render through
 * it; the slot holds the drawer's content.
 */
defineProps({
  /** The element the panel renders as. */
  tag: { type: String, default: 'div' },
  /** The width the left handle sets. */
  panel: { type: Object, required: true },
  /** The left handle's accessible name. */
  label: { type: String, required: true },
  /** The reading margin the right handle sets; null leaves the right edge without a handle. */
  margin: { type: Object, default: null },
  /** Whether the handles show; false while the panel covers the ticket drawer or is covered by the document drawer. */
  handles: { type: Boolean, default: true },
  /** The edge the panel's border draws on: `s` for a side drawer, `t` for a sheet that rises from the bottom. */
  border: { type: /** @type {import('vue').PropType<'s' | 't'>} */ (String), default: 's' },
});
</script>

<template>
  <Sheet :tag="tag" bg-color="surface" :border="border" class="drawer-panel">
    <template v-if="handles">
      <ResizeHandle
        class="drawer-panel-handle"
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
        class="drawer-panel-handle"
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
