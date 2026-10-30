<script setup>
import { useId } from 'vue';

// A labelled single-line field. Enter emits commit and Escape emits cancel, both with the default prevented so
// the drawer's own Escape handling leaves the drawer open. Other attributes go to the input.
defineProps({
  label: { type: String, default: '' },
  type: { type: String, default: 'text' },
  placeholder: { type: String, default: '' },
  error: { type: String, default: '' },
  // Focus the input when it mounts. 'select' also selects its text.
  autofocus: { type: [Boolean, String], default: false },
});
const emit = defineEmits(['commit', 'cancel']);
const model = defineModel({ type: String, default: '' });
defineOptions({ inheritAttrs: false });
const id = useId();
</script>

<template>
  <div :class="['field', { invalid: error }]">
    <label v-if="label" class="field-label" :for="id">{{ label }}</label>
    <input
      v-bind="$attrs"
      :id="id"
      v-model="model"
      v-autofocus="autofocus"
      class="input"
      :type="type"
      :placeholder="placeholder"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="error ? `${id}-error` : undefined"
      @keydown.enter.prevent="emit('commit')"
      @keydown.esc.prevent="emit('cancel')"
    />
    <p v-if="error" :id="`${id}-error`" class="field-hint">{{ error }}</p>
  </div>
</template>
