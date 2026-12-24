<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';

/**
 * One ticket on one line: its type glyph, code and title, then whatever the `end` slot holds. The title ellipses
 * when the line is short, and the code and the end slot keep their width. The `code` and `title` slots replace the
 * ticket's own text, such as to mark a search match.
 */
const props = defineProps({
  /** The ticket: `code`, `title` and `type`. */
  ticket: { type: Object, required: true },
});
</script>

<template>
  <Flex align="center" class="ticket-line" gap="small" tag="span">
    <TypeGlyph v-if="props.ticket.type" :ticket-type="props.ticket.type" />
    <Block class="ticket-line-code" tag="span"
      ><slot name="code">{{ props.ticket.code }}</slot></Block
    >
    <Block class="ticket-line-title" tag="span"
      ><slot name="title">{{ props.ticket.title }}</slot></Block
    >
    <slot name="end" />
  </Flex>
</template>

<style scoped>
.ticket-line {
  min-width: 0;
}

.ticket-line-code {
  flex-shrink: 0;
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}

.ticket-line-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
