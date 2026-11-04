<script setup>
import { computed, useId } from 'vue';
import { makeControlProps } from '@/props/makeControlProps.js';
import ControlHint from './ControlHint.vue';

/**
 * A labelled single-line field. Enter emits commit and Escape emits cancel, both with the default prevented so
 * the drawer's own Escape handling leaves the drawer open. Other attributes go to the input.
 */
const props = defineProps(
  /** The shared control props come from makeControlProps: label, hint, errorMessages and disabled. */
  makeControlProps({
    /** The input's type attribute. */
    type: { type: String, default: 'text' },
    /** Text shown while the input is empty. */
    placeholder: { type: String, default: '' },
    /** Focus the input when it mounts. 'select' also selects its text. */
    autofocus: { type: [Boolean, String], default: false },
  }),
);
/**
 * Events the field sends to the parent.
 *
 * - `commit` is sent when Enter is pressed.
 * - `cancel` is sent when Escape is pressed.
 *
 * @type {{(e: 'commit'): void, (e: 'cancel'): void}}
 */
const emit = defineEmits(['commit', 'cancel']);
const model = defineModel({ type: String, default: '' });
defineOptions({ inheritAttrs: false });
const id = useId();
const errorMessage = computed(() => [props.errorMessages].flat().find(Boolean) ?? '');
const describedby = computed(() => (errorMessage.value && `${id}-error`) || (props.hint && `${id}-hint`) || undefined);
</script>

<template>
  <div :class="['field', { invalid: errorMessage }]">
    <label v-if="label" class="field-label" :for="id">{{ label }}</label>
    <input
      v-bind="$attrs"
      :id="id"
      v-model="model"
      v-autofocus="autofocus"
      class="input"
      :type="type"
      :placeholder="placeholder"
      :disabled="disabled"
      :aria-invalid="errorMessage ? 'true' : undefined"
      :aria-describedby="describedby"
      @keydown.enter.prevent="emit('commit')"
      @keydown.esc.prevent="emit('cancel')"
    />
    <p v-if="errorMessage" :id="`${id}-error`" class="field-hint">{{ errorMessage }}</p>
    <ControlHint v-else-if="hint" :id="`${id}-hint`">{{ hint }}</ControlHint>
  </div>
</template>
