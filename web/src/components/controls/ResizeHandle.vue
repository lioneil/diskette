<script setup>
// A caller names the handle with `aria-label`, which falls through to the root.
defineProps({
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
    :aria-valuemax="max"
    :aria-valuemin="min"
    :aria-valuenow="value"
    :class="[`resize-handle-${edge}`, { 'resize-handle-active': active }]"
    aria-orientation="vertical"
    class="resize-handle"
    role="separator"
    tabindex="0"
  ></div>
</template>

<style scoped>
/* A 10px hit area straddling a panel's edge, with a 2px line that shows on hover, focus and drag */
.resize-handle {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 10px;
  z-index: 1;
  cursor: col-resize;
  touch-action: none;
}
.resize-handle-left {
  left: -5px;
}
.resize-handle-right {
  right: -5px;
}
.resize-handle::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  background: transparent;
  transition: background var(--dur-fast) var(--ease);
}
.resize-handle-left::after {
  left: 4px;
}
.resize-handle-right::after {
  right: 4px;
}
.resize-handle:hover::after,
.resize-handle:focus-visible::after,
.resize-handle-active::after {
  background: var(--accent);
}
.resize-handle:focus-visible {
  outline: none;
}
</style>
