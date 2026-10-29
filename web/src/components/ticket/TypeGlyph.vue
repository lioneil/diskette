<script setup>
import IconBug from '@/components/icons/IconBug.vue';
import IconLightbulb from '@/components/icons/IconLightbulb.vue';
import IconSquareCheck from '@/components/icons/IconSquareCheck.vue';
import IconZap from '@/components/icons/IconZap.vue';

defineProps({ type: { type: String, default: 'task' } });

const TYPE_ICON = { feature: IconLightbulb, task: IconSquareCheck, bug: IconBug, epic: IconZap };
</script>

<template>
  <span :class="['dk-type', type]"><component :is="TYPE_ICON[type] || IconSquareCheck" /></span>
</template>

<style scoped>
.dk-type {
  display: inline-flex;
  color: var(--text-dim);
}
.dk-type .i {
  width: 14px;
  height: 14px;
}
.dk-type.feature {
  color: var(--success);
}
.dk-type.task {
  color: var(--info);
}
.dk-type.bug {
  color: var(--error);
}
.dk-type.epic {
  color: var(--viz-7);
}
</style>
