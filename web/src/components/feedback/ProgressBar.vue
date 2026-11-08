<script setup>
import { computed } from 'vue';
import { makeTypeProps } from '@/props/makeTypeProps.js';

const props = defineProps(
  makeTypeProps({
    /** The progress, from 0 to 100. */
    modelValue: { type: Number, default: 0 },
    /** The color of the fill: `success`, `warning` or `error`. With no type the fill is the accent color. */
    type: {
      type: /** @type {import('vue').PropType<'success' | 'warning' | 'error' | null>} */ (String),
      default: null,
    },
    /** The height of the bar in pixels. */
    height: { type: Number, default: 6 },
    /** Whether the bar shows unknown progress with a sweeping fill. */
    indeterminate: { type: Boolean, default: false },
  }),
);

const percent = computed(() => Math.min(100, Math.max(0, props.modelValue)));
</script>

<template>
  <div
    :class="['progress-bar', { 'progress-bar-indeterminate': props.indeterminate }]"
    role="progressbar"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-valuenow="props.indeterminate ? undefined : percent"
    :style="{ height: `${props.height}px` }"
  >
    <div
      :class="['progress-bar-fill', `progress-bar-fill-${props.type ?? 'accent'}`]"
      :style="props.indeterminate ? undefined : { width: `${percent}%` }"
    ></div>
  </div>
</template>

<style scoped>
.progress-bar {
  overflow: hidden;
  border-radius: var(--radius-pill);
  background: var(--track);
}

.progress-bar-fill {
  height: 100%;
  border-radius: inherit;
  transition: width 0.3s var(--ease-out);
}

.progress-bar-fill-accent {
  background: var(--accent);
}

.progress-bar-fill-success {
  background: var(--success);
}

.progress-bar-fill-warning {
  background: var(--warning);
}

.progress-bar-fill-error {
  background: var(--error);
}

.progress-bar-indeterminate .progress-bar-fill {
  width: 35%;
  animation: progress-bar-sweep 1.3s var(--ease) infinite;
}

@keyframes progress-bar-sweep {
  0% {
    transform: translateX(-100%);
  }

  100% {
    transform: translateX(300%);
  }
}
</style>
