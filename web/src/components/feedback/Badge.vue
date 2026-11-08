<script setup>
import { makeTypeProps } from '@/props/makeTypeProps.js';
import { makeVariantProps } from '@/props/makeVariantProps.js';

/** A small pill that holds a count or a short word. With no type it is neutral. */
const props = defineProps(
  makeTypeProps(
    makeVariantProps({
      /** `soft` fills the pill, and `outline` draws a border with no fill. */
      variant: {
        type: /** @type {import('vue').PropType<'soft' | 'outline'>} */ (String),
        default: 'soft',
      },
    }),
  ),
);
</script>

<template>
  <span :class="['badge', `badge-${props.variant}`, { [`badge-type-${props.type}`]: props.type }]"><slot /></span>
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

.badge-type-primary {
  --badge-type: var(--primary);
  --badge-type-soft: var(--primary-soft);
}

.badge-type-info {
  --badge-type: var(--info);
  --badge-type-soft: var(--info-soft);
}

.badge-type-success {
  --badge-type: var(--success);
  --badge-type-soft: var(--success-soft);
}

.badge-type-warning {
  --badge-type: var(--warning);
  --badge-type-soft: var(--warning-soft);
}

.badge-type-error {
  --badge-type: var(--error);
  --badge-type-soft: var(--error-soft);
}

.badge-soft {
  background: var(--badge-type-soft, var(--hover));
  color: var(--badge-type, var(--text-dim));
}

.badge-outline {
  border: 1px solid var(--badge-type, var(--border-strong));
  color: var(--badge-type, var(--text-dim));
}
</style>
