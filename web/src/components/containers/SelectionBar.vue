<script setup>
import { computed, ref } from 'vue';
import SlideYReverseTransition from '@/components/animations/SlideYReverseTransition.vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useSelectionBarCompact } from '@/composables/useSelectionBarCompact.js';
import { useSplitAttrs } from '@/composables/useSplitAttrs.js';
import { useToolbarNavigation } from '@/composables/useToolbarNavigation.js';

/**
 * A floating toolbar at the bottom of the page that shows while something is selected. It teleports to the body, draws
 * the count as plain text, and holds its actions in a roving Tab stop. Name it with `aria-label`: `class` and `style`
 * go to the strip that centers the tray, and every other attribute to the tray. The default slot holds the actions,
 * and every action shows its icon alone while the labeled bar would overflow the window.
 */
const props = defineProps({
  /** Whether the tray shows. */
  active: { type: Boolean, default: false },
  /** The count the tray draws. */
  text: { type: String, default: '' },
});

defineOptions({ inheritAttrs: false });

const { rootAttrs, elementAttrs } = useSplitAttrs();

/** @type {import('vue').Ref<{ $el: HTMLElement } | null>} */
const strip = ref(null);
/** @type {import('vue').Ref<{ $el: HTMLElement } | null>} */
const tray = ref(null);
const trayElement = useComponentElement(tray);
useSelectionBarCompact({
  strip: useComponentElement(strip),
  tray: trayElement,
  watched: computed(() => [props.text, props.active]),
});
const { onKeydown, onFocusin, onFocusout } = useToolbarNavigation(trayElement);
</script>

<template>
  <Teleport to="body">
    <Flex ref="strip" class="selection-bar" gap="none" justify="center" v-bind="rootAttrs">
      <SlideYReverseTransition>
        <Sheet
          v-if="active"
          ref="tray"
          border
          border-color="strong"
          class="selection-bar-tray"
          elevation="float"
          role="toolbar"
          rounded="default"
          v-bind="elementAttrs"
          @focusin="onFocusin"
          @focusout="onFocusout"
          @keydown="onKeydown"
        >
          <Flex align="center" class="selection-bar-actions" gap="x-small">
            <Block class="selection-bar-count" tag="span">{{ text }}</Block>
            <slot />
          </Flex>
        </Sheet>
      </SlideYReverseTransition>
    </Flex>
  </Teleport>
</template>

<style scoped>
.selection-bar {
  position: fixed;
  right: 0;
  bottom: calc(var(--space-5) + env(safe-area-inset-bottom));
  left: 0;
  /* A sheet and its scrim, one level below the sheet, both cover the bar, so the bar sits a level under the scrim */
  z-index: calc(var(--z-sheet) - 2);
  pointer-events: none;
}

.selection-bar-tray {
  max-width: calc(100% - var(--space-6));
  padding: var(--space-2) 10px;
  overflow-x: auto;
  pointer-events: auto;
  scrollbar-width: thin;
}

.selection-bar-actions {
  min-width: max-content;
}

.selection-bar-actions > :slotted(*) {
  flex-shrink: 0;
}

.selection-bar-count {
  flex-shrink: 0;
  padding: 0 var(--space-2);
  font-size: 13px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
</style>
