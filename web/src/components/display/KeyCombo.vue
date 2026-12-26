<script setup>
import Flex from '@/components/containers/Flex.vue';
import Kbd from '@/components/display/Kbd.vue';

/**
 * A keyboard shortcut drawn as keycaps. `mod` stands for the platform's command key, and `then`, `to` and `or` are
 * drawn as words between keycaps.
 */
const props = defineProps({
  /** The tokens of the shortcut, in order, such as `['Mod', 'Shift', 'P']` or `['G', 'then', 'B']`. */
  keys: { type: /** @type {import('vue').PropType<string[]>} */ (Array), default: () => [] },
  /** The tokens to draw marked, such as the ones a search matched. */
  marked: { type: /** @type {import('vue').PropType<string[]>} */ (Array), default: () => [] },
});

const words = ['then', 'to', 'or'];
</script>

<template>
  <Flex align="center" gap="x-small" inline tag="span">
    <template v-for="(token, index) in props.keys" :key="index">
      <Kbd v-if="token.toLowerCase() === 'mod'" :color="props.marked.includes(token) ? 'primary' : 'default'" mod />
      <small v-else-if="words.includes(token)" class="key-combo-word">{{ token }}</small>
      <Kbd v-else :color="props.marked.includes(token) ? 'primary' : 'default'">{{ token }}</Kbd>
    </template>
  </Flex>
</template>

<style scoped>
.key-combo-word {
  align-self: center;
  padding: 0 2px;
  font-size: var(--fs-xs);
  color: var(--text-dim);
}
</style>
