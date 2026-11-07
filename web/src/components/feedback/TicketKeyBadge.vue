<script setup>
import Badge from '@/components/feedback/Badge.vue';

/** The project's ticket key, the prefix of every ticket code, as a badge. */
defineProps({
  /** The ticket key, such as `DEV`. */
  text: { type: String, required: true },
});
</script>

<template>
  <Badge title="Ticket key">{{ text }}</Badge>
</template>
