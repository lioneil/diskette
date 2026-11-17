<script setup>
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';

/**
 * The heading of a ticket section: a button that holds a chevron, the section's title and an optional count and
 * collapses the section, and, in the actions slot beside it, the section's buttons. The chevron hangs in the left
 * padding of the drawer body so the title stays in line with the section's content.
 */
const props = defineProps({
  /** The section's title. */
  title: { type: String, required: true },
  /** How many items the section holds; omitted draws no count. */
  count: { type: Number, default: undefined },
  /** Whether the section's content is hidden. */
  collapsed: { type: Boolean, default: false },
  /** The id of the section's content, which the button controls. */
  controls: { type: String, required: true },
});

/**
 * Events the heading sends to the parent.
 *
 * - `toggle` is sent when the button is pressed.
 *
 * @type {{(e: 'toggle'): void}}
 */
const emit = defineEmits(['toggle']);
</script>

<template>
  <Flex tag="h5" align="center" gap="small" class="section-header">
    <Button
      unstyled
      class="section-header-toggle"
      :aria-expanded="!props.collapsed"
      :aria-controls="props.controls"
      @click="emit('toggle')"
    >
      <IconChevronDown size="small" class="section-header-chevron" />
      {{ props.title }}
      <em v-if="props.count !== undefined" class="section-header-count">{{ props.count }}</em>
    </Button>
    <slot name="actions" />
  </Flex>
</template>

<style scoped>
.section-header {
  margin: 0 0 10px;
  font-size: var(--fs-sm);
  font-weight: 700;
  color: var(--text);
}
.section-header-count {
  font-style: normal;
  font-weight: 600;
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}
.section-header-toggle {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 26px;
  margin: 0 0 0 -20px;
  padding: 2px 8px 2px 20px;
  border: 0;
  border-radius: var(--radius-control);
  background: none;
  font: inherit;
  letter-spacing: inherit;
  color: inherit;
  cursor: pointer;
}
.section-header-toggle:hover {
  background: var(--hover);
}
.section-header-toggle:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: 0;
  background: var(--hover);
}
.section-header-chevron {
  position: absolute;
  left: 3px;
  top: 50%;
  translate: 0 -50%;
  color: var(--text-dim);
  transition: transform var(--dur) var(--ease);
}
.section-header-toggle[aria-expanded='false'] .section-header-chevron {
  transform: rotate(-90deg);
}
@media (max-width: 760px) {
  .section-header :slotted(*),
  .section-header-toggle {
    min-height: 28px;
  }
  .section-header-toggle {
    margin-left: -18px;
    padding-left: 18px;
  }
  .section-header-chevron {
    left: 2px;
  }
}
</style>
