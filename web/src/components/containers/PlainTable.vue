<script setup>
const props = defineProps({
  /** The caption of the table. */
  caption: { type: String, default: '' },
});
</script>

<template>
  <table class="plain-table">
    <caption v-if="props.caption" class="plain-table-caption">
      {{
        props.caption
      }}
    </caption>
    <slot />
  </table>
</template>
