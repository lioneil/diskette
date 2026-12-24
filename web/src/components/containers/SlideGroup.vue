<script setup>
import { useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useSlideGroup } from '@/composables/useSlideGroup.js';

// A row of content that scrolls sideways when it does not fit, without a scrollbar. A fade at each edge shows that
// more content is hidden past it. The scroller is out of the Tab order, where a browser puts a scroller that holds no
// Tab stop of its own.
const scroller = useTemplateRef('scroller');
const { moreStart, moreEnd } = useSlideGroup(useComponentElement(scroller));
</script>

<template>
  <Block :data-more-end="moreEnd" :data-more-start="moreStart" class="slide-group">
    <Block ref="scroller" class="slide-group-scroller" tabindex="-1"
      ><Block class="slide-group-content"><slot /></Block
    ></Block>
  </Block>
</template>

<style scoped>
.slide-group {
  position: relative;
  min-width: 0;
}

.slide-group-scroller {
  overflow-x: auto;
  scrollbar-width: none;
  /* Room for the focus ring of the content at each edge */
  padding: 4px;
  margin: -4px;
}

.slide-group-content {
  width: max-content;
}

.slide-group-scroller::-webkit-scrollbar {
  display: none;
}

/* Each fade reaches as far out as the scroller's margin */
.slide-group::before,
.slide-group::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  width: 32px;
  pointer-events: none;
  z-index: 1;
  opacity: 0;
  transition: opacity var(--dur-fast) var(--ease);
}

.slide-group::before {
  left: -4px;
  background: linear-gradient(to right, var(--surface), transparent);
}

.slide-group::after {
  right: -4px;
  background: linear-gradient(to left, var(--surface), transparent);
}

.slide-group[data-more-start='true']::before,
.slide-group[data-more-end='true']::after {
  opacity: 1;
}
</style>
