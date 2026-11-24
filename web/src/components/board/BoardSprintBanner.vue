<script setup>
import Banner from '@/components/feedback/Banner.vue';
import Button from '@/components/controls/Button.vue';
import { useMeta } from '@/composables/useMeta.js';
import { useBoardSprintBanner } from '@/composables/useBoardSprintBanner.js';

// The banner under the board's toolbar while sprints are on and none is active. With write access it offers to plan a
// sprint or to turn sprints off; a viewer sees the message alone.
/**
 * @type {{ (e: 'off'): void }}
 */
const emit = defineEmits(['off']);
const { canWrite } = useMeta();
const { plan, turnOff } = useBoardSprintBanner(() => emit('off'));
</script>

<template>
  <Banner role="status" title="No active sprint" body="The board shows every ticket until a sprint starts.">
    <template v-if="canWrite" #actions>
      <Button color="info" variant="soft" size="x-small" @click="plan">Plan a sprint</Button>
      <Button color="info" variant="soft" size="x-small" @click="turnOff">Turn off sprints</Button>
    </template>
  </Banner>
</template>
