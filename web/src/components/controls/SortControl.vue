<script setup>
import IconArrowUpDown from '@/components/icons/IconArrowUpDown.vue';
import IconArrowUp from '@/components/icons/IconArrowUp.vue';
import IconArrowDown from '@/components/icons/IconArrowDown.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import Button from '@/components/controls/Button.vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import VisuallyHidden from '@/components/display/VisuallyHidden.vue';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { makeItemsProps } from '@/props/makeItemsProps.js';
import { makeDisabledProps } from '@/props/makeDisabledProps.js';

/**
 * The sort button and its menu. The parent owns the choices; a pick or a step from the closed button is passed up.
 * `disabled` disables the button, and the menu cannot open. Other attributes go to the button, so an `aria-label`
 * replaces the name its text and direction give it.
 */
defineProps({
  ...makeItemsProps({
    /** The key of an item that holds its label. */
    itemTitle: 'label',
    /** The key of an item that identifies it. */
    itemValue: 'key',
  }),
  ...makeDisabledProps(),
  /** The current choice, drawn on the button. */
  text: { type: String, required: true },
  /** The sort direction. When set, an arrow follows the text and the button's name says the direction. */
  direction: { type: String, default: undefined, validator: (v) => v === 'asc' || v === 'desc' },
  /** What a screen reader hears before a choice stepped from the closed button. */
  name: { type: String, default: 'Sort by' },
  /** Keeps the text on the button at phone width, where it otherwise shows the icon alone. */
  persistentText: { type: Boolean, default: false },
  /** The button's size, as `Button` takes it. */
  size: { type: /** @type {import('vue').PropType<'x-small' | 'small'>} */ (String), default: 'small' },
});

/**
 * Events the control sends to the parent.
 *
 * - `pick` is sent with the row's key when a row is chosen from the open menu.
 * - `step` is sent with the row's key when the arrow keys change the choice from the closed button.
 *
 * @type {{(e: 'pick', key: string): void; (e: 'step', key: string): void}}
 */
const emit = defineEmits(['pick', 'step']);
defineOptions({ inheritAttrs: false });

const isPhone = useMediaQuery('(max-width: 760px)');
</script>

<template>
  <DropMenu
    :item-title="itemTitle"
    :item-value="itemValue"
    :items="items"
    :keep-open="false"
    :name="name"
    role="menuitemradio"
    @pick="emit('pick', $event)"
    @step="emit('step', $event)"
  >
    <template #trigger="{ open, toggle, keys }">
      <Button
        :aria-expanded="open"
        :aria-label="direction ? `Sort by ${text}, ${direction === 'asc' ? 'ascending' : 'descending'}` : undefined"
        :class="`sort-control-button sort-control-button-${size}`"
        :disabled="disabled"
        :size="size"
        aria-haspopup="menu"
        v-bind="$attrs"
        @click="toggle"
        @keydown="keys"
      >
        <IconArrowUpDown class="sort-control-icon" size="default" />
        <template v-if="!isPhone || persistentText">{{ text }}</template>
        <VisuallyHidden v-else>{{ text }}</VisuallyHidden>
        <component
          :is="direction === 'asc' ? IconArrowUp : IconArrowDown"
          v-if="direction"
          class="sort-control-direction"
          size="default"
        />
        <IconChevronDown size="small" />
      </Button>
    </template>
  </DropMenu>
</template>

<style scoped>
.sort-control-button {
  flex-shrink: 0;
}
/* As tall as a button with an 18px icon, such as Add beside it in a section's header */
.sort-control-button-x-small {
  min-height: 28px;
}
.sort-control-button[aria-expanded='true'] {
  background: var(--hover);
  color: var(--text);
}
.sort-control-icon,
.sort-control-direction {
  color: var(--text-dim);
}

@media (max-width: 760px) {
  .sort-control-button-small {
    min-height: 36px;
  }
}
</style>
