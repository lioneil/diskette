<script setup>
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import { makeDisabledProps } from '@/props/makeDisabledProps.js';
import { makeTagProps } from '@/props/makeTagProps.js';

/**
 * One row of a sidebar: an icon, a label, an optional count and anything in the `append` slot. It is a router link with
 * `to`, and otherwise the element `tag` names: an inert span, or a `button` that picks something. Attributes such as
 * `title` and listeners such as `click` go to the row. `disabled` makes the row inert and dimmed.
 */
const props = defineProps({
  ...makeDisabledProps(),
  ...makeTagProps({ tag: 'span' }),
  /** The route a router link row goes to. */
  to: { type: /** @type {import('vue').PropType<string | object>} */ ([String, Object]), default: undefined },
  /** Whether the row marks the current page. */
  active: { type: Boolean, default: false },
  /** The count drawn at the end of the row. */
  count: { type: /** @type {import('vue').PropType<number | string>} */ ([Number, String]), default: undefined },
});

/** The element the row renders as: a router link, or the element `tag` names. */
const root = computed(() => (props.to !== undefined ? RouterLink : props.tag));
/** The address a router link takes, from which it computes its own `href`. */
const link = computed(() => (props.to !== undefined ? { to: props.to } : {}));
const current = computed(() => (props.active && props.to !== undefined ? 'page' : undefined));
</script>

<template>
  <component
    :is="root"
    v-bind="link"
    :aria-current="current"
    :aria-disabled="props.disabled ? 'true' : undefined"
    :class="['nav-row', { 'nav-row-active': props.active, 'nav-row-disabled': props.disabled }]"
  >
    <Flex align="center" gap="small" tag="span">
      <slot name="icon" />
      <Block class="nav-row-label" tag="span"><slot /></Block>
      <Block v-if="props.count !== undefined" class="nav-row-count" tag="span">{{ props.count }}</Block>
      <slot name="append" />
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

/* A button row drops the browser's button look; at no specificity of its own, so every row rule here still wins. */
:where(button.nav-row) {
  width: 100%;
  border: 0;
  background: none;
  font-family: inherit;
  line-height: inherit;
  text-align: left;
  cursor: pointer;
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
