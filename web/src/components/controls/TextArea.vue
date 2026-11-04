<script setup>
import { computed, useId } from 'vue';
import { makeControlProps } from '@/props/makeControlProps.js';
import ControlHint from './ControlHint.vue';

/** A labelled multi-line field. Other attributes go to the textarea. */
const props = defineProps(
  /** The shared control props come from makeControlProps: label, hint, errorMessages and disabled. */
  makeControlProps(),
);
const model = defineModel({ type: String, default: '' });
defineOptions({ inheritAttrs: false });
const id = useId();
const errorMessage = computed(() => [props.errorMessages].flat().find(Boolean) ?? '');
const describedby = computed(() => (errorMessage.value && `${id}-error`) || (props.hint && `${id}-hint`) || undefined);
</script>

<template>
  <div :class="['field', { invalid: errorMessage }]">
    <label v-if="label" class="field-label" :for="id">{{ label }}</label>
    <textarea
      v-bind="$attrs"
      :id="id"
      v-model="model"
      class="textarea"
      :disabled="disabled"
      :aria-invalid="errorMessage ? 'true' : undefined"
      :aria-describedby="describedby"
    ></textarea>
    <p v-if="errorMessage" :id="`${id}-error`" class="field-hint">{{ errorMessage }}</p>
    <ControlHint v-else-if="hint" :id="`${id}-hint`">{{ hint }}</ControlHint>
  </div>
</template>
