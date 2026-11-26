<script setup>
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import { makeDisabledProps } from '@/props/makeDisabledProps.js';

/**
 * One row of the sidebar: an icon, a label and an optional count. It is a router link with `to`, an anchor with
 * `href` and an inert span with neither. Attributes such as `title` and listeners such as `click` go to the row.
 * `disabled` makes the row inert and dimmed.
 */
const props = defineProps({
  ...makeDisabledProps(),
  /** The route a router link row goes to. */
  to: { type: /** @type {import('vue').PropType<string | object>} */ ([String, Object]), default: undefined },
  /** The address an anchor row goes to. */
  href: { type: String, default: undefined },
  /** Whether the row marks the current page or the current choice. */
  active: { type: Boolean, default: false },
  /** The count drawn at the end of the row. */
  count: { type: /** @type {import('vue').PropType<number | string>} */ ([Number, String]), default: undefined },
});

/** The element the row renders as: a router link, an anchor or an inert span. */
const root = computed(() => (props.to !== undefined && RouterLink) || (props.href !== undefined && 'a') || 'span');
/** The one address attribute the root takes: a router link gets `to` and computes its own `href`. */
const link = computed(
  () => (props.to !== undefined && { to: props.to }) || (props.href !== undefined && { href: props.href }) || {},
);
const current = computed(() => (props.active ? (props.to !== undefined && 'page') || 'true' : undefined));
</script>

<template>
  <component
    :is="root"
    v-bind="link"
    :aria-current="current"
    :aria-disabled="props.disabled ? 'true' : undefined"
    :class="['nav-row', { 'nav-row-active': props.active, 'nav-row-disabled': props.disabled }]"
  >
    <Flex tag="span" align="center" gap="small">
      <slot name="icon" />
      <Block tag="span" class="nav-row-label"><slot /></Block>
      <Block v-if="props.count !== undefined" tag="span" class="nav-row-count">{{ props.count }}</Block>
    </Flex>
  </component>
</template>

<style scoped>
.nav-row {
  display: block;
  flex-shrink: 0;
  padding: 7px 10px;
  border-radius: var(--radius-sm);
  color: var(--text-dim);
  font-size: var(--fs-md);
  text-decoration: none;
  white-space: nowrap;
  overflow: hidden;
  transition:
    background var(--dur-instant),
    color var(--dur-instant);
}

.nav-row:not(.nav-row-active):hover {
  background: var(--hover);
  color: var(--text);
}

.nav-row-active {
  background: var(--accent-soft);
  color: var(--accent);
}

.nav-row-disabled {
  opacity: 0.55;
  cursor: default;
}

.nav-row-disabled:hover {
  background: none;
  color: var(--text-dim);
}

.nav-row-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.nav-row-count {
  margin-left: auto;
  font-size: var(--fs-xs);
  font-variant-numeric: tabular-nums;
  color: var(--text-dim);
}

.nav-row[aria-current] .nav-row-count {
  color: var(--accent);
}
</style>
