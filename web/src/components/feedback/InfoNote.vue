<script setup>
import IconInfo from '@/components/icons/IconInfo.vue';

/** A small note with an info glyph. Attributes such as `role` pass to the paragraph. */
const props = defineProps({
  /** `info` or `warning`, which colors the text. */
  variant: { type: /** @type {import('vue').PropType<'info' | 'warning'>} */ (String), default: 'info' },
});
</script>

<template>
  <p :class="['info-note', `info-note-${props.variant}`]">
    <IconInfo class="info-note-icon" />
    <span><slot /></span>
  </p>
</template>

<style scoped>
.info-note {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 0;
  font-size: var(--fs-xs);
  line-height: 1.45;
  color: var(--text-dim);
}

.info-note-warning {
  color: var(--warning);
}

.info-note-icon {
  flex-shrink: 0;
  width: 14px;
  height: 14px;
  margin-top: 1px;
}

.info-note :slotted(code) {
  font-family: var(--font-mono);
  font-size: 0.95em;
  color: var(--text);
}
</style>
