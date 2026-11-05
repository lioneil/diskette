<script setup>
import Flex from '@/components/containers/Flex.vue';
import Kbd from '@/components/controls/Kbd.vue';

/**
 * A keyboard shortcut drawn as keycaps. `mod` stands for the platform's command key, and `then` and `to` are drawn as
 * words between keycaps.
 */
const props = defineProps({
  /** The tokens of the shortcut, in order, such as `['Mod', 'Shift', 'P']` or `['G', 'then', 'B']`. */
  keys: { type: /** @type {import('vue').PropType<string[]>} */ (Array), default: () => [] },
  /** `small` or `default`, the size of each keycap. */
  size: { type: /** @type {import('vue').PropType<'small' | 'default'>} */ (String), default: 'default' },
});

const words = ['then', 'to'];
</script>

<template>
  <Flex tag="span" inline align="center" gap="x-small">
    <template v-for="(token, index) in props.keys" :key="index">
      <Kbd v-if="token.toLowerCase() === 'mod'" mod :size="props.size" />
      <small v-else-if="words.includes(token)" class="key-combo-word">{{ token }}</small>
      <Kbd v-else :size="props.size">{{ token }}</Kbd>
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
