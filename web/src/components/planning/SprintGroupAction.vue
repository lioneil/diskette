<script setup>
import Button from '@/components/controls/Button.vue';
import VisuallyHidden from '@/components/display/VisuallyHidden.vue';
import IconCheckCheck from '@/components/icons/IconCheckCheck.vue';
import IconZap from '@/components/icons/IconZap.vue';

/**
 * The button that moves a sprint on: Start for a planned sprint, Complete for the active one. When Start is refused
 * the reason is the button's tooltip and a hidden line a screen reader reads with it.
 */
const props = defineProps({
  /** The sprint's state, `planned` for Start and `active` for Complete. */
  state: { type: String, required: true },
  /** Why Start is refused, empty when it is allowed. */
  reason: { type: String, default: '' },
  /** Whether the sprint's change is being saved. */
  busy: { type: Boolean, default: false },
  /** The id of the hidden reason line. */
  describedBy: { type: String, default: '' },
  /** Stretches the button to the width of its row, at the height of a touch target. */
  block: { type: Boolean, default: false },
});

/**
 * Events the action sends to the parent.
 *
 * - `start` is sent when Start is clicked.
 * - `complete` is sent when Complete is clicked.
 *
 * @type {{(e: 'start'): void, (e: 'complete'): void}}
 */
const emit = defineEmits(['start', 'complete']);
</script>

<template>
  <template v-if="props.state === 'planned'">
    <Button
      variant="outline"
      :class="{ 'sprint-group-action-block': props.block }"
      :aria-disabled="props.reason || props.busy ? 'true' : undefined"
      :aria-busy="props.busy || undefined"
      :aria-describedby="props.reason ? props.describedBy : undefined"
      :title="props.reason || undefined"
      @click="emit('start')"
    >
      <IconZap size="small" />
      Start
    </Button>
    <VisuallyHidden v-if="props.reason" :id="props.describedBy">{{ props.reason }}</VisuallyHidden>
  </template>
  <Button
    v-else
    type="primary"
    variant="solid"
    :class="{ 'sprint-group-action-block': props.block }"
    :aria-disabled="props.busy ? 'true' : undefined"
    :aria-busy="props.busy || undefined"
    @click="emit('complete')"
  >
    <IconCheckCheck size="small" />
    Complete
  </Button>
</template>

<style scoped>
.sprint-group-action-block {
  width: 100%;
  min-height: 40px;
}
</style>
