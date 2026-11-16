<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import List from '@/components/containers/List.vue';
import ListItem from '@/components/containers/ListItem.vue';
import Divider from '@/components/display/Divider.vue';
import PlanningEpicTicket from '@/components/planning/PlanningEpicTicket.vue';

/**
 * One group of an expanded epic's tickets: the sprint's or the Backlog's heading, with Active after the active
 * sprint's, and the epic's tickets in it.
 */
defineProps({
  /** The group: `key`, `title`, `state` (set on the active sprint) and `tickets`. */
  group: { type: Object, required: true },
});

/**
 * A ticket of the group was picked.
 *
 * @type {(e: 'pick', code: string) => void}
 */
const emit = defineEmits(['pick']);
</script>

<template>
  <Flex align="center" gap="small" class="planning-epic-ticket-group-heading">
    <h3 class="planning-epic-ticket-group-name">{{ group.title }}</h3>
    <Block v-if="group.state" tag="span" class="planning-epic-ticket-group-state">{{ group.state }}</Block>
    <Divider class="planning-epic-ticket-group-rule" />
  </Flex>
  <List role="group" :aria-label="group.title" gap="none">
    <ListItem v-for="t in group.tickets" :key="t.code" role="none">
      <PlanningEpicTicket :ticket="t" @pick="emit('pick', $event)" />
    </ListItem>
  </List>
</template>

<style scoped>
.planning-epic-ticket-group-heading {
  margin: 10px 0 2px 8px;
}

.planning-epic-ticket-group-name {
  margin: 0;
  font-family: var(--font-sans);
  font-size: var(--fs-xs);
  font-weight: 600;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  color: var(--text-dim);
}

.planning-epic-ticket-group-state {
  font-size: var(--fs-xs);
  font-weight: 500;
  color: var(--text-dim);
}

.planning-epic-ticket-group-rule {
  flex: 1;
}
</style>
