<script setup>
import { shallowRef, useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Grid from '@/components/containers/Grid.vue';
import SearchHeaderButton from '@/components/controls/SearchHeaderButton.vue';
import SearchHeaderField from '@/components/controls/SearchHeaderField.vue';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useSearchHeader } from '@/composables/useSearchHeader.js';
import { useSearchShortcut } from '@/composables/useSearchShortcut.js';

/**
 * A header that shows its own content, a magnifier button and an `append` slot, and turns into a full-width search
 * field when the button, or "/" when `shortcut` is "/", is pressed. A host binds any other key through `open()`. The
 * field closes on Escape, on its clear button when empty, and when focus leaves it empty; a query keeps it open. "/"
 * does nothing while the button is hidden, or while the header is inside an inert element, whose field cannot take
 * focus.
 */
const props = defineProps({
  /**
   * The accessible name, which a caller writes as `aria-label`, given to its button and its field, and the field's
   * placeholder when none is set.
   */
  ariaLabel: { type: String, required: true },
  /** Text shown while the field is empty; the accessible name when empty. */
  placeholder: { type: String, default: '' },
  /** The key that opens the field, shown in the button's tooltip. Only "/" is bound here. */
  shortcut: { type: String, default: null },
  /** Lets the closed face wrap onto further lines. */
  wrap: { type: Boolean, default: false },
  /** Leaves the search button out, for a host that cannot be searched yet; an open field stays open. */
  hideButton: { type: Boolean, default: false },
});
const model = defineModel({ type: String, default: '' });

const button = useTemplateRef('button');
const header = useTemplateRef('header');
const headerElement = useComponentElement(header);
const field = useTemplateRef('field');
const { isOpen, isClosing, open, close } = useSearchHeader(model, button, field);
useSearchShortcut(
  shallowRef({ focus: open }),
  () => props.shortcut === '/' && !props.hideButton && !headerElement.value?.closest('[inert]'),
);

defineExpose({ open });
</script>

<template>
  <Grid
    ref="header"
    gap="none"
    class="search-header"
    :data-open="isOpen || undefined"
    :data-closing="isClosing || undefined"
  >
    <Flex align="center" gap="small" :wrap="props.wrap" class="search-header-closed">
      <slot />
      <Block class="search-header-spacer" />
      <SearchHeaderButton
        v-if="!props.hideButton"
        ref="button"
        :aria-label="props.ariaLabel"
        :shortcut="props.shortcut"
        @click="open"
      />
      <slot name="append" />
    </Flex>
    <SearchHeaderField
      v-if="isOpen"
      ref="field"
      v-model="model"
      :aria-label="props.ariaLabel"
      :placeholder="props.placeholder || props.ariaLabel"
      :closing="isClosing"
      @close="close"
    />
  </Grid>
</template>

<style scoped>
/* One grid cell holds both faces, so the header is as tall as the taller one. While open, the closed face leaves the
   flow but stays laid out, hidden, so the button's spot can be measured for the magnifier's flight; closing puts it
   back in the flow. `visibility: hidden` also takes its controls out of the Tab order and the accessibility tree. */
.search-header {
  position: relative;
  flex: 1 1 auto;
  align-items: center;
  min-width: 0;
}

.search-header > * {
  grid-area: 1 / 1;
  min-width: 0;
}

.search-header-closed {
  align-content: flex-start;
  flex: 1 1 auto;
  transition:
    opacity var(--dur-instant) var(--ease) 80ms,
    visibility 0s;
}

.search-header[data-open]:not([data-closing]) .search-header-closed {
  position: absolute;
  inset: 0;
}

.search-header[data-open] .search-header-closed {
  opacity: 0;
  visibility: hidden;
  transition:
    opacity var(--dur-instant) var(--ease),
    visibility 0s linear var(--dur-instant);
}

.search-header-spacer {
  flex: 1 1 0;
  min-width: 0;
}

@media (prefers-reduced-motion: reduce) {
  .search-header-closed,
  .search-header[data-open] .search-header-closed {
    transition: none;
  }
}
</style>
