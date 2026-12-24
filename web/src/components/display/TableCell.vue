<script setup>
const props = defineProps({
  /** Whether the cell is a header, drawn as a `th`. */
  header: { type: Boolean, default: false },
  /** What a header cell names, for assistive technology. */
  scope: { type: /** @type {import('vue').PropType<'col' | 'row' | ''>} */ (String), default: '' },
});
</script>

<template>
  <component
    :is="props.header ? 'th' : 'td'"
    :scope="props.header && props.scope ? props.scope : undefined"
    class="table-cell"
  >
    <slot />
  </component>
</template>
