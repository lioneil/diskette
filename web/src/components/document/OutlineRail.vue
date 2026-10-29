<script setup>
import Button from '@/components/controls/Button.vue'
import { useOutline } from '@/composables/useOutline.js'

// A rail of marks in the left gutter, one per heading of the Markdown shown in scroller, with the
// heading in view marked. Hovering or focusing the rail opens the outline, where a heading is
// picked to scroll to it, opening its document first when that is closed. A document's headings are
// listed once it has loaded. The outline is grouped by the file the headings come from: the ticket,
// each document, and the comments together.
const props = defineProps({ scroller: { type: Object, default: null } })

const { headings, groups, active, LEAST, go } = useOutline(() => props.scroller)
</script>

<template>
  <nav v-if="headings.length >= LEAST" class="dk-outline" aria-label="Outline">
    <div class="dk-outline-rail" tabindex="0" aria-label="Outline, focus to list the headings">
      <div v-for="g in groups" :key="g.label + g.file" class="marks">
        <span v-for="n in g.items" :key="n" :class="['mark', `l${headings[n].level}`, { on: n === active }]"></span>
      </div>
    </div>
    <div class="dk-outline-pop">
      <section v-for="g in groups" :key="g.label + g.file" class="grp" :aria-label="g.label">
        <p class="grp-head" :title="g.file || undefined"><b>{{ g.label }}</b><span v-if="g.file">{{ g.file }}</span></p>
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
