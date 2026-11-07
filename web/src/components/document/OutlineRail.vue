<script setup>
import { computed } from 'vue';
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
  <nav v-if="shown" class="outline-rail" aria-label="Outline">
    <div class="outline-rail-track" tabindex="0" aria-label="Outline, focus to list the headings">
      <div v-for="g in groups" :key="g.label + g.file" class="marks">
        <span v-for="n in g.items" :key="n" :class="['mark', `l${headings[n].level}`, { on: n === active }]"></span>
      </div>
    </div>
    <div class="outline-rail-popover">
      <section v-for="g in groups" :key="g.label + g.file" class="grp" :aria-label="g.label">
        <p class="grp-head" :title="g.file || undefined">
          <b>{{ g.label }}</b
          ><span v-if="g.file">{{ g.file }}</span>
        </p>
        <Button
          v-for="n in g.items"
          :key="n"
          variant="bare"
          :class="[`l${headings[n].level}`, { on: n === active }]"
          :aria-current="n === active ? 'location' : undefined"
          @click="go(n)"
        >
          {{ headings[n].text }}
        </Button>
      </section>
    </div>
  </nav>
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
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 6px 4px;
  max-height: calc(100dvh - 200px);
  overflow: hidden;
  border-radius: var(--radius-sm);
  outline-offset: 0;
}
.outline-rail-track .marks {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.outline-rail-track .mark {
  display: block;
  height: 2px;
  width: 12px;
  border-radius: 1px;
  background: var(--border-strong);
  flex-shrink: 0;
  transition:
    width var(--dur-fast) var(--ease),
    background var(--dur-fast) var(--ease);
}
.outline-rail-track .mark.l2 {
  width: 9px;
  margin-left: 3px;
}
.outline-rail-track .mark.l3 {
  width: 6px;
  margin-left: 6px;
}
.outline-rail-track .mark.on {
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
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 6px;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-btn);
  box-shadow: var(--shadow-float);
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
.outline-rail-popover .grp {
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.outline-rail-popover .grp + .grp {
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px solid var(--border);
}
.outline-rail-popover .grp-head {
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
  margin: 0;
  padding: 4px 8px 3px;
  font-size: var(--fs-xs);
  color: var(--text-dim);
  white-space: nowrap;
}
.outline-rail-popover .grp-head b {
  color: var(--text);
  font-weight: 700;
  flex-shrink: 0;
}
.outline-rail-popover .grp-head span {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.outline-rail-popover button {
  display: block;
  width: 100%;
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
.outline-rail-popover button.l1 {
  color: var(--text);
  font-weight: 600;
}
.outline-rail-popover button.l2 {
  padding-left: 18px;
}
.outline-rail-popover button.l3 {
  padding-left: 30px;
}
.outline-rail-popover button:hover {
  background: var(--hover);
  color: var(--text);
}
.outline-rail-popover button.on {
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
