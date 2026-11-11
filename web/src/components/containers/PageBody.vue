<script setup>
import Block from '@/components/containers/Block.vue';

// A page's body in two parts: an aside and the main content. The aside comes first in the DOM so it is reached first.
// With placement `wrap` it floats on the inline end inside the main content's flow, so the main content's lines run
// round it and continue under it once they pass its end. The gap is padding on a fill the color of the surface, so
// whatever the main content paints under the float, such as a hover fill, stops at the gap's outer edge. The fill also
// reaches the `bleedBlock` and `bleedInline` distances past the main content's top and inline end edges, where the main content's own boxes
// draw, with the aside kept where it is. With `top` the aside is across the full width above the main content.
const props = defineProps({
  /** `wrap` floats the aside inside the main content; `top` draws it above the main content. */
  placement: {
    type: /** @type {import('vue').PropType<'wrap' | 'top' | 'pane'>} */ (String),
    default: 'top',
    validator: (/** @type {string} */ v) => ['wrap', 'top', 'pane'].includes(v),
  },
  /** The width of the aside's content when it is wrapped. */
  asideWidth: { type: String, default: '232px' },
  /** How far the main content's own boxes reach past its top edge. */
  bleedBlock: { type: String, default: '0px' },
  /** How far the main content's own boxes reach past its inline end edge. */
  bleedInline: { type: String, default: '0px' },
});
</script>

<template>
  <Block
    :class="['page-body', { 'page-body-wrap': props.placement === 'wrap' }]"
    :style="{
      '--page-body-aside-width': props.asideWidth,
      '--page-body-bleed-block': props.bleedBlock,
      '--page-body-bleed-inline': props.bleedInline,
    }"
  >
    <Block :class="['page-body-aside', { 'page-body-aside-wrap': props.placement === 'wrap' }]"
      ><slot name="aside"
    /></Block>
    <Block><slot /></Block>
  </Block>
</template>

<style scoped>
.page-body {
  display: flow-root;
}

.page-body-aside:not(.page-body-aside-wrap) {
  margin-bottom: var(--space-4);
}

.page-body-aside-wrap {
  float: inline-end;
  width: calc(var(--page-body-aside-width) + var(--space-6) + var(--page-body-bleed-inline));
  margin: calc(-1 * var(--page-body-bleed-block)) calc(-1 * var(--page-body-bleed-inline)) 0 0;
  padding: var(--page-body-bleed-block) var(--page-body-bleed-inline) 14px var(--space-6);
  background: var(--surface);
}
</style>
