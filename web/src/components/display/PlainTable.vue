<script setup>
const props = defineProps({
  /** The caption of the table. */
  caption: { type: String, default: '' },
  /** Whether the caption is visually hidden and still read by assistive technology. */
  hideCaption: { type: Boolean, default: false },
});
</script>

<template>
  <table class="plain-table">
    <caption v-if="props.caption" :class="['plain-table-caption', { 'plain-table-caption-hidden': props.hideCaption }]">
      {{
        props.caption
      }}
    </caption>
    <slot />
  </table>
</template>

<style scoped>
.plain-table-caption-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
