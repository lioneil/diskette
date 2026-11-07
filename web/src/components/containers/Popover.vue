<script setup>
import { computed } from 'vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';

/**
 * A floating panel fixed at a position the caller computes, such as the popover on a chip. It draws nothing while
 * closed. With `arrow` it grows an arrow that points back at the anchor, on the top edge or, with `above`, on the
 * bottom edge. Attributes such as `role`, `aria-label` and listeners pass to the panel.
 */
const props = defineProps({
  /** Whether the panel is drawn. */
  open: { type: Boolean, default: false },
  /** The distance in pixels from the window's top edge. */
  top: { type: Number, default: 0 },
  /** The distance in pixels from the window's left edge. */
  left: { type: Number, default: 0 },
  /** Whether the panel sits above its anchor, which moves the arrow to the bottom edge and the entrance to its bottom. */
  above: { type: Boolean, default: false },
  /** The distance in pixels from the panel's left edge to the arrow's tip; no arrow is drawn without it. */
  arrow: { type: Number, default: undefined },
  /** The tallest the panel grows before it scrolls: a number of pixels or a CSS length. */
  maxHeight: { type: [Number, String], default: undefined },
});

const panelStyle = computed(() => ({
  top: `${props.top}px`,
  left: `${props.left}px`,
  maxHeight: typeof props.maxHeight === 'number' ? `${props.maxHeight}px` : props.maxHeight,
}));
</script>

<template>
  <Sheet
    v-if="props.open"
    border
    border-color="strong"
    rounded="float"
    elevation="float"
    data-popover="popover"
    :class="['popover', { 'popover-with-arrow': props.arrow !== undefined, 'popover-above': props.above }]"
    :style="panelStyle"
  >
    <Block
      v-if="props.arrow !== undefined"
      tag="span"
      class="popover-arrow"
      aria-hidden="true"
      :style="{ left: `${props.arrow}px` }"
    />
    <Flex direction="column">
      <slot />
    </Flex>
  </Sheet>
</template>

<style scoped>
.popover {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  position: fixed;
  z-index: var(--z-popover);
  max-height: calc(100vh - 16px);
  padding: 12px;
  overflow-y: auto;
  transform-origin: top;
  animation: dk-pop-in var(--dur) var(--ease-out);
}

.popover-above {
  transform-origin: bottom;
}

.popover-with-arrow {
  overflow: visible;
}

.popover-arrow {
  position: absolute;
  top: 0;
  width: 11px;
  height: 11px;
  border-top: 1px solid;
  border-left: 1px solid;
  border-color: inherit;
  background: inherit;
  transform: translate(-50%, -50%) rotate(45deg);
}

.popover-above .popover-arrow {
  top: 100%;
  transform: translate(-50%, -50%) rotate(225deg);
}

@media (prefers-reduced-motion: reduce) {
  .popover {
    animation: none;
  }
}
</style>
