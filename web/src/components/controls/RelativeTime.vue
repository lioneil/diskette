<script setup>
import { useFormat } from '@/composables/useFormat.js';

/** A moment as text relative to now, such as "3 hours ago", with the full date as its tooltip. */
const props = defineProps({
  /** The moment, as an ISO date or timestamp. */
  iso: { type: String, required: true },
});

const { formatDate, relativeTime } = useFormat();
</script>

<template>
  <time class="relative-time" :datetime="props.iso" :title="formatDate(props.iso)">{{ relativeTime(props.iso) }}</time>
</template>
