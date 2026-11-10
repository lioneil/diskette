<script setup>
import { computed } from 'vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import Button from '@/components/controls/Button.vue';
import { useOutline } from '@/composables/useOutline.js';

// A rail of marks in the left gutter, one per heading of the Markdown shown in scroller, with the
// heading in view marked. Hovering or focusing the rail opens the outline, where a heading is
// picked to scroll to it, opening its document first when that is closed. A document's headings are
// listed once it has loaded. The outline is grouped by the file the headings come from: the ticket,
// each document, and the comments together.
const props = defineProps({
  /** The element whose headings the rail outlines. */
  scroller: { type: /** @type {import('vue').PropType<HTMLElement>} */ (Object), default: null },
});

const { headings, groups, active, LEAST, go } = useOutline(() => props.scroller);
const shown = computed(() => headings.value.length >= LEAST);

defineExpose({ shown });
</script>

<template>
  <Block v-if="shown" tag="nav" class="outline-rail" aria-label="Outline">
    <Flex
      direction="column"
      gap="large"
      class="outline-rail-track"
      tabindex="0"
      aria-label="Outline, focus to list the headings"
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
    <Sheet
      bg-color="surface"
      border
      border-color="strong"
      rounded="button"
      elevation="float"
      class="outline-rail-popover"
    >
      <Flex
        v-for="g in groups"
        :key="g.label + g.file"
        tag="section"
        direction="column"
        class="outline-rail-group"
        :aria-label="g.label"
      >
        <Flex tag="p" align="baseline" gap="small" class="outline-rail-group-head" :title="g.file || undefined">
          <strong class="outline-rail-group-label">{{ g.label }}</strong>
          <Block v-if="g.file" tag="span" class="outline-rail-group-file">{{ g.file }}</Block>
        </Flex>
        <Button
          v-for="n in g.items"
          :key="n"
          unstyled
          :class="[
            'outline-rail-heading',
            {
              'outline-rail-heading-level-1': headings[n].level === 1,
              'outline-rail-heading-level-2': headings[n].level === 2,
              'outline-rail-heading-level-3': headings[n].level === 3,
            },
            { 'outline-rail-heading-active': n === active },
          ]"
          :aria-current="n === active ? 'location' : undefined"
          @click="go(n)"
        >
          {{ headings[n].text }}
        </Button>
      </Flex>
    </Sheet>
  </Block>
</template>

<style scoped>
/* Outline: marks in the drawer's left gutter, and the headings over them on hover or focus */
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
.outline-rail-popover {
  position: absolute;
  top: 0;
  left: 0;
  width: min(300px, calc(var(--ticket-drawer-width, 480px) - 40px));
  max-height: calc(100dvh - 200px);
  overflow-y: auto;
  padding: 6px;
  opacity: 0;
  visibility: hidden;
  translate: -4px 0;
  transition:
    opacity var(--dur-fast) var(--ease) 120ms,
    translate var(--dur-fast) var(--ease) 120ms,
    visibility 0s linear 260ms;
}
.outline-rail:hover .outline-rail-popover,
.outline-rail:focus-within .outline-rail-popover {
  opacity: 1;
  visibility: visible;
  translate: 0 0;
  transition-delay: 0s;
}
.outline-rail-group + .outline-rail-group {
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px solid var(--border);
}
.outline-rail-group-head {
  min-width: 0;
  margin: 0;
  padding: 4px 8px 3px;
  font-size: var(--fs-xs);
  color: var(--text-dim);
  white-space: nowrap;
}
.outline-rail-group-label {
  color: var(--text);
  font-weight: 700;
  flex-shrink: 0;
}
.outline-rail-group-file {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.outline-rail-heading {
  text-align: left;
  border: 0;
  background: none;
  font: inherit;
  font-size: var(--fs-sm);
  line-height: 1.35;
  color: var(--text-dim);
  padding: 5px 8px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex-shrink: 0;
}
.outline-rail-heading.outline-rail-heading-level-1 {
  color: var(--text);
  font-weight: 600;
}
.outline-rail-heading-level-2 {
  padding-left: 18px;
}
.outline-rail-heading-level-3 {
  padding-left: 30px;
}
.outline-rail-heading:hover {
  background: var(--hover);
  color: var(--text);
}
.outline-rail-heading.outline-rail-heading-active {
  background: var(--hover);
  color: var(--text);
  font-weight: 600;
}

@media (max-width: 760px) {
  .outline-rail {
    display: none;
  }
}
</style>
