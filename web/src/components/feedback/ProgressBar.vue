<script setup>
import { computed } from 'vue';
import { makeColorProps } from '@/props/makeColorProps.js';

const props = defineProps({
  ...makeColorProps({ color: 'primary' }),
  /** The progress, from 0 to 100. */
  modelValue: { type: Number, default: 0 },
  /** The height of the bar in pixels. */
  height: { type: Number, default: 6 },
  /** Whether the bar shows unknown progress with a sweeping fill. */
  indeterminate: { type: Boolean, default: false },
});

const percent = computed(() => Math.min(100, Math.max(0, props.modelValue)));
</script>

<template>
  <div
    :aria-valuenow="props.indeterminate ? undefined : percent"
    :class="['progress-bar', { 'progress-bar-indeterminate': props.indeterminate }]"
    :data-color="props.color"
    :style="{ height: `${props.height}px` }"
    aria-valuemax="100"
    aria-valuemin="0"
    role="progressbar"
  >
    <div :style="props.indeterminate ? undefined : { width: `${percent}%` }" class="progress-bar-fill"></div>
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
  background: var(--color);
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
