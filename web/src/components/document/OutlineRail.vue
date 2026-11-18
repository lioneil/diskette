<script setup>
import { useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import Flex from '@/components/containers/Flex.vue';
import { useOutlineMenu } from '@/composables/useOutlineMenu.js';

// A rail of marks in the left gutter, one per heading of the Markdown shown in scroller, with the
// heading in view marked. Hovering the rail, or pressing Enter, Space or Down on the focused rail, opens the outline
// in a drop menu, where a heading is picked to scroll to it, opening its document first when that is closed. A
// document's headings are listed once it has loaded. The outline is grouped by the file the headings come from: the
// ticket, each document, and the comments together.
const props = defineProps({
  /** The element whose headings the rail outlines. */
  scroller: { type: /** @type {import('vue').PropType<HTMLElement>} */ (Object), default: null },
});

const menu = useTemplateRef('menu');
const track = useTemplateRef('track');
const { headings, groups, active, shown, items, pick, onPointerenter, onPointerleave, onKeydown } = useOutlineMenu(
  () => props.scroller,
  menu,
  track,
);

defineExpose({ shown });
</script>

<template>
  <Block v-if="shown" tag="nav" class="outline-rail" aria-label="Outline">
    <Flex
      ref="track"
      direction="column"
      gap="large"
      class="outline-rail-track"
      tabindex="0"
      aria-label="Outline, focus to list the headings"
      @pointerenter="onPointerenter"
      @pointerleave="onPointerleave"
      @keydown="onKeydown"
    >
      <Flex v-for="g in groups" :key="g.label + g.file" direction="column" gap="small">
        <Block
          v-for="n in g.items"
          :key="n"
          tag="span"
          :class="[
            'outline-rail-mark',
            {
              'outline-rail-mark-level-2': headings[n].level === 2,
              'outline-rail-mark-level-3': headings[n].level === 3,
            },
            { 'outline-rail-mark-active': n === active },
          ]"
        />
      </Flex>
    </Flex>
    <DropMenu
      ref="menu"
      :items="items"
      role="menuitemradio"
      max-width="min(300px, calc(var(--ticket-drawer-width, 480px) - 40px))"
      :keep-open="false"
      @pick="pick"
    />
  </Block>
</template>

<style scoped>
/* Outline: marks in the drawer's left gutter */
.outline-rail {
  position: absolute;
  z-index: 2;
  top: 71px;
  left: 3px;
}
.outline-rail-track {
  padding: 6px 4px;
  max-height: calc(100dvh - 200px);
  overflow: hidden;
  border-radius: var(--radius-sm);
  outline-offset: 0;
}
.outline-rail-mark {
  height: 2px;
  width: 12px;
  background: var(--border-strong);
  flex-shrink: 0;
  transition:
    width var(--dur-fast) var(--ease),
    background var(--dur-fast) var(--ease);
}
.outline-rail-mark-level-2 {
  width: 9px;
  margin-left: 3px;
}
.outline-rail-mark-level-3 {
  width: 6px;
  margin-left: 6px;
}
.outline-rail-mark.outline-rail-mark-active {
  background: var(--accent);
  width: 14px;
  margin-left: 0;
}
@media (max-width: 760px) {
  .outline-rail {
    display: none;
  }
}
</style>
