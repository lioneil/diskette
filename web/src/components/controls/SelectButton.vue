<script setup>
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';

/** A button that looks like a select and opens a menu. The slot draws what leads the value, such as a dot. */
const props = defineProps({
  /** The accessible name of the button; empty leaves the visible text to name it. */
  label: { type: String, default: '' },
  /** Whether the menu it opens is open. */
  expanded: { type: Boolean, default: false },
  /** The chosen value, drawn after the slot. */
  value: { type: String, default: '' },
  /** `small` or `default`. */
  size: { type: /** @type {import('vue').PropType<'small' | 'default'>} */ (String), default: 'default' },
});
</script>

<template>
  <Button
    variant="bare"
    :class="['select-button', `select-button-${props.size}`]"
    aria-haspopup="menu"
    :aria-expanded="props.expanded"
    :aria-label="props.label || undefined"
  >
    <Flex tag="span" align="center" gap="small">
      <slot />
      <span class="select-button-value">{{ props.value }}</span>
    </Flex>
    <IconChevronDown class="select-button-chevron" />
  </Button>
</template>

<style scoped>
.select-button {
  position: relative;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-control);
  background: var(--bg);
  color: var(--text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.select-button:focus-visible {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.select-button-default {
  width: 100%;
  padding: 9px 28px 9px 11px;
  font-size: 14px;
}

.select-button-small {
  width: auto;
  padding: 5px 28px 5px 8px;
  font-size: var(--fs-md);
}

.select-button-value {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.select-button-chevron {
  position: absolute;
  top: 50%;
  right: 10px;
  width: 10px;
  height: 10px;
  color: var(--text-dim);
  transform: translateY(-50%);
  pointer-events: none;
}

@media (max-width: 760px) {
  .select-button-default {
    font-size: 16px;
  }
}
</style>
