<script setup>
import Flex from '@/components/containers/Flex.vue';
import IconBug from '@/components/icons/IconBug.vue';
import IconLightbulb from '@/components/icons/IconLightbulb.vue';
import IconSquareCheck from '@/components/icons/IconSquareCheck.vue';
import IconZap from '@/components/icons/IconZap.vue';
import { makeDisabledProps } from '@/props/makeDisabledProps.js';

/**
 * The icon of a ticket type, in the type's own color. `disabled` draws the glyph in the dim color in place of the type's
 * color.
 */
const props = defineProps({
  ...makeDisabledProps(),
  /** The ticket type: `feature`, `task`, `bug` or `epic`. Any other type draws the task icon in the dim color. */
  ticketType: { type: String, default: 'task' },
  /** The icon's size on the icon scale: `x-small`, `small`, `default`, `large` or `x-large`. */
  size: {
    type: /** @type {import('vue').PropType<'x-small' | 'small' | 'default' | 'large' | 'x-large'>} */ (String),
    default: 'small',
  },
});

const TYPE_ICON = { feature: IconLightbulb, task: IconSquareCheck, bug: IconBug, epic: IconZap };

/** The class of each type's color. */
const TYPE_CLASS = {
  feature: 'type-glyph-feature',
  task: 'type-glyph-task',
  bug: 'type-glyph-bug',
  epic: 'type-glyph-epic',
};
</script>

<template>
  <Flex
    :class="['type-glyph', props.disabled ? 'type-glyph-disabled' : TYPE_CLASS[props.ticketType]]"
    inline
    tag="span"
  >
    <component :is="TYPE_ICON[props.ticketType] || IconSquareCheck" :size="props.size" />
  </Flex>
</template>

<style scoped>
.type-glyph {
  color: var(--text-dim);
}
.type-glyph-disabled {
  color: var(--text-dim);
}
.type-glyph-feature {
  color: var(--success);
}
.type-glyph-task {
  color: var(--info);
}
.type-glyph-bug {
  color: var(--error);
}
.type-glyph-epic {
  color: var(--viz-7);
}
</style>
