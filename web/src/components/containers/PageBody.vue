<script setup>
import Block from '@/components/containers/Block.vue';

// A page's body in two parts: an aside and the main content. The aside comes first in the DOM so it is reached first.
// With placement `wrap` it floats on the inline end inside the main content's flow, so the main content's lines run
// round it and continue under it once they pass its end. The gap is padding on a fill the color of the surface, so
// whatever the main content paints under the float, such as a hover fill, stops at the card's edge. With `top` the
// aside is across the full width above the main content.
const props = defineProps({
  /** `wrap` floats the aside inside the main content; `top` draws it above the main content. */
  placement: {
    type: /** @type {import('vue').PropType<'wrap' | 'top'>} */ (String),
    default: 'top',
    validator: (/** @type {string} */ v) => ['wrap', 'top'].includes(v),
  },
  /** The width of the aside's content when it is wrapped. */
  asideWidth: { type: String, default: '232px' },
});
</script>

<template>
  <Block
    :class="['page-body', { 'page-body-wrap': props.placement === 'wrap' }]"
    :style="{ '--page-body-aside-width': props.asideWidth }"
  >
    <Block :class="['page-body-aside', { 'page-body-aside-wrap': props.placement === 'wrap' }]"
      ><slot name="aside"
    /></Block>
    <Block class="page-body-main"><slot /></Block>
  </Block>
</template>

<style scoped>
.page-body {
  display: flow-root;
}

.page-body-aside:not(.page-body-aside-wrap) {
  margin-bottom: 16px;
}

.page-body-aside-wrap {
  float: inline-end;
  width: calc(var(--page-body-aside-width) + 24px);
  padding: 0 0 14px 24px;
  background: var(--surface);
}

.page-body-main {
  min-width: 0;
}
</style>
