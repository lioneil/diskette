<script setup>
import Button from '@/components/controls/Button.vue';
import CardHeader from '@/components/containers/CardHeader.vue';
import Flex from '@/components/containers/Flex.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';

/**
 * The heading of a Planning group: a chevron that collapses the group's rows, the group's name, a line for its badges
 * and tally, an optional hint, and an actions area on the right.
 */
const props = defineProps({
  /** The id of the heading, which the group names in its `aria-labelledby`. */
  id: { type: String, required: true },
  /** The group's name. */
  title: { type: String, required: true },
  /** Whether the group's rows are hidden. */
  collapsed: { type: Boolean, default: false },
  /** The id of the rows the chevron controls. */
  controls: { type: String, required: true },
  /** The accessible name of the chevron. */
  label: { type: String, required: true },
  /** The heading level; a group inside Closed sprints uses `h3`. */
  tag: { type: /** @type {import('vue').PropType<'h2' | 'h3'>} */ (String), default: 'h2' },
});

/**
 * Events the header sends to the parent.
 *
 * - `toggle` is sent when the chevron is clicked.
 *
 * @type {{(e: 'toggle'): void}}
 */
const emit = defineEmits(['toggle']);
</script>

<template>
  <CardHeader align="start" class="planning-group-header">
    <Button
      icon
      data-chevron
      :aria-expanded="!props.collapsed"
      :aria-controls="props.controls"
      :aria-label="props.label"
      class="planning-group-header-chevron"
      @click="emit('toggle')"
    >
      <IconChevronDown size="default" />
    </Button>
    <Flex direction="column" gap="none" class="planning-group-header-titles">
      <component :is="props.tag" :id="props.id" class="planning-group-header-title">{{ props.title }}</component>
      <Flex wrap align="center" gap="small" class="planning-group-header-sub">
        <slot name="sub" />
      </Flex>
      <p v-if="$slots.hint" class="planning-group-header-hint"><slot name="hint" /></p>
    </Flex>
    <Flex v-if="$slots.actions" align="center" gap="small" class="planning-group-header-actions">
      <slot name="actions" />
    </Flex>
  </CardHeader>
</template>

<style scoped>
.planning-group-header {
  padding: 12px 12px 6px 8px;
}

.planning-group-header-chevron {
  margin-top: 1px;
}

.planning-group-header-chevron svg {
  transform: rotate(-90deg);
  transition: transform var(--dur) var(--ease);
}

.planning-group-header-chevron[aria-expanded='true'] svg {
  transform: none;
}

.planning-group-header-titles {
  flex: 1;
  min-width: 0;
  padding-top: 3px;
}

.planning-group-header-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: var(--fs-title-sm);
  font-weight: 600;
  line-height: 1.2;
  color: var(--heading);
  overflow-wrap: anywhere;
}

.planning-group-header-sub {
  margin-top: 6px;
  font-size: var(--fs-sm);
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}

.planning-group-header-hint {
  margin: 6px 0 0;
  font-size: var(--fs-md);
  color: var(--text-dim);
}

.planning-group-header-actions {
  flex-shrink: 0;
}
</style>
