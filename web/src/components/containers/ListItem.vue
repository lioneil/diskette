<script setup>
const props = defineProps({
  /** The first line of the item. */
  title: { type: String, default: '' },
  /** The second line of the item. */
  subtitle: { type: String, default: '' },
});
</script>

<template>
  <li class="list-item">
    <span v-if="props.title" class="list-item-title">{{ props.title }}</span>
    <span v-if="props.subtitle" class="list-item-subtitle">{{ props.subtitle }}</span>
    <slot />
  </li>
</template>
