<script setup>
/** A small pill that holds a count or a short word. */
const props = defineProps({
  /** `default`, `soft` or `warning`. */
  variant: {
    type: /** @type {import('vue').PropType<'default' | 'soft' | 'warning'>} */ (String),
    default: 'default',
  },
});
</script>

<template>
  <span :class="['badge', `badge-${props.variant}`]"><slot /></span>
</template>

<style scoped>
.badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  min-width: 18px;
  height: 18px;
  margin: 0;
  padding: 0 6px;
  border-radius: 9px;
  font-family: var(--font-sans);
  font-size: var(--fs-2xs);
  font-weight: 600;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.badge-default {
  background: var(--hover);
  color: var(--text-dim);
}

.badge-soft {
  background: var(--accent-soft);
  color: var(--accent);
}

.badge-warning {
  background: var(--warning-soft);
  color: var(--warning);
}
</style>
