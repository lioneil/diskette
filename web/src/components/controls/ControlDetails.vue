<script setup>
import SlideYTransition from '@/components/animations/SlideYTransition.vue';
import Block from '@/components/containers/Block.vue';
import ControlErrorMessages from '@/components/controls/ControlErrorMessages.vue';
import ControlHint from '@/components/controls/ControlHint.vue';
import { makeHintProps } from '@/props/makeHintProps.js';

// The line under a field's box: its error messages while it is invalid, otherwise its hint, sliding in and out.
const props = defineProps({
  ...makeHintProps(),
  /** The error messages to list while the field is invalid. */
  messages: { type: /** @type {import('vue').PropType<string[]>} */ (Array), default: () => [] },
  /** The id the field's `aria-describedby` points to when the messages show. */
  errorId: { type: String, default: '' },
  /** The id the field's `aria-describedby` points to when the hint shows. */
  hintId: { type: String, default: '' },
  /** Whether the messages show in place of the hint. */
  invalid: { type: Boolean, default: false },
  /** Whether the hint shows while the field is valid. */
  showsHint: { type: Boolean, default: false },
  /** Whether the line keeps its height while it is empty. */
  reserved: { type: Boolean, default: false },
});
</script>

<template>
  <Block :class="['control-details', { 'control-details-reserved': props.reserved }]">
    <SlideYTransition>
      <ControlErrorMessages v-if="props.invalid" :id="props.errorId" :messages="props.messages" />
      <ControlHint v-else-if="props.showsHint" :id="props.hintId">{{ props.hint }}</ControlHint>
    </SlideYTransition>
  </Block>
</template>

<style scoped>
.control-details {
  padding-left: var(--space-3);
  font-family: var(--font-sans);
  font-weight: 400;
  line-height: 16px;
}

.control-details:not(.control-details-reserved):empty {
  display: none;
}

.control-details-reserved {
  min-height: 16px;
}
</style>
