<script setup>
defineProps({
  /** The handle's accessible name. */
  label: { type: String, required: true },
  /** The panel edge the handle sits on. */
  edge: { type: String, default: 'left', validator: (v) => v === 'left' || v === 'right' },
  /** The size the handle sets, in pixels. */
  value: { type: Number, required: true },
  /** The smallest size. */
  min: { type: Number, required: true },
  /** The largest size. */
  max: { type: Number, required: true },
  /** Whether a drag is under way. */
  active: { type: Boolean, default: false },
});
</script>

<template>
  <div
    class="dk-resize-handle"
    :class="[edge, { active }]"
    role="separator"
    aria-orientation="vertical"
    tabindex="0"
    :aria-label="label"
    :aria-valuenow="value"
    :aria-valuemin="min"
    :aria-valuemax="max"
  ></div>
</template>

<style scoped>
/* A 10px hit area straddling a panel's edge, with a 2px line that shows on hover, focus and drag */
.dk-resize-handle {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 10px;
  z-index: 1;
  cursor: col-resize;
  touch-action: none;
}
.dk-resize-handle.left {
  left: -5px;
}
.dk-resize-handle.right {
  right: -5px;
}
.dk-resize-handle::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  background: transparent;
  transition: background var(--dur-fast) var(--ease);
}
.dk-resize-handle.left::after {
  left: 4px;
}
.dk-resize-handle.right::after {
  right: 4px;
}
.dk-resize-handle:hover::after,
.dk-resize-handle:focus-visible::after,
.dk-resize-handle.active::after {
  background: var(--accent);
}
.dk-resize-handle:focus-visible {
  outline: none;
}
</style>
