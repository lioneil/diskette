<script setup>
import Block from '@/components/containers/Block.vue';
import Sheet from '@/components/containers/Sheet.vue';

// A page's body in four parts: a header, an aside, the main content and a footer. They come in that order in the DOM
// in every placement, so the header is reached first and the aside before the main content.
// With placement `wrap` the aside floats on the inline end inside the main content's flow, so the main content's lines run
// round it and continue under it once they pass its end. The gap is padding on a fill the color of the surface, so
// whatever the main content paints under the float, such as a hover fill, stops at the gap's outer edge. The fill also
// reaches the `bleedBlock` and `bleedInline` distances past the main content's top and inline end edges, where the main
// content's own boxes draw, with the aside kept where it is. With `top` the aside is across the full width above the main
// content. In both the footer is across the full width and starts below the aside and the main content.
// With `pane` the body is two columns: the header, the main content and the footer in the first, and the aside in the
// second across all three. The aside is a pane with its own fill and a border on its inline start, which reaches the top,
// inline end and bottom edges of the scrolling body that holds this one, by the `--drawer-body-padding-top`,
// `--drawer-body-padding-inline` and `--drawer-body-padding-bottom` distances that body publishes. The pane is at least as
// tall as that body, and its content stays at the top while the body scrolls. The pane reaches those edges with fixed
// paddings; inside a reading drawer body, whose inline padding is a percentage, it stops short.
const props = defineProps({
  /** `wrap` floats the aside inside the main content; `top` draws it above the main content; `pane` draws it as a full-height pane beside everything else. */
  placement: {
    type: /** @type {import('vue').PropType<'wrap' | 'top' | 'pane'>} */ (String),
    default: 'top',
    validator: (/** @type {string} */ v) => ['wrap', 'top', 'pane'].includes(v),
  },
  /** The width of the aside's content when it is wrapped, or of the whole pane in the `pane` placement. */
  asideWidth: { type: String, default: '232px' },
  /** How far the main content's own boxes reach past its top edge. */
  bleedBlock: { type: String, default: '0px' },
  /** How far the main content's own boxes reach past its inline end edge. */
  bleedInline: { type: String, default: '0px' },
});
</script>

<template>
  <Block
    :class="[
      'page-body',
      { 'page-body-wrap': props.placement === 'wrap', 'page-body-pane': props.placement === 'pane' },
    ]"
    :style="{
      '--page-body-aside-width': props.asideWidth,
      '--page-body-bleed-block': props.bleedBlock,
      '--page-body-bleed-inline': props.bleedInline,
    }"
  >
    <Block class="page-body-header"><slot name="header" /></Block>
    <Sheet
      :variant="props.placement === 'pane' ? 'solid' : 'plain'"
      bg-color="surface-2"
      :border="props.placement === 'pane' ? 's' : false"
      :class="[
        'page-body-aside',
        { 'page-body-aside-wrap': props.placement === 'wrap', 'page-body-aside-pane': props.placement === 'pane' },
      ]"
    >
      <Block class="page-body-aside-content"><slot name="aside" /></Block>
    </Sheet>
    <Block class="page-body-main"><slot /></Block>
    <Block :class="['page-body-footer', { 'page-body-footer-clear': props.placement !== 'pane' }]">
      <slot name="footer" />
    </Block>
  </Block>
</template>

<style scoped>
.page-body {
  display: flow-root;
}

.page-body-footer-clear {
  clear: both;
}

.page-body-aside:not(.page-body-aside-wrap):not(.page-body-aside-pane) {
  margin-bottom: var(--space-4);
}

.page-body-aside-wrap {
  float: inline-end;
  width: calc(var(--page-body-aside-width) + var(--space-6) + var(--page-body-bleed-inline));
  margin: calc(-1 * var(--page-body-bleed-block)) calc(-1 * var(--page-body-bleed-inline)) 0 0;
  padding: var(--page-body-bleed-block) var(--page-body-bleed-inline) 14px var(--space-6);
  background: var(--surface);
}

.page-body-pane {
  display: grid;
  grid-template-columns: minmax(0, 1fr) calc(var(--page-body-aside-width) - var(--drawer-body-padding-inline, 0px));
  grid-template-rows: auto auto 1fr;
  column-gap: var(--drawer-body-padding-inline, 0px);
  min-height: 100%;
}

.page-body-pane > .page-body-header,
.page-body-pane > .page-body-main,
.page-body-pane > .page-body-footer {
  grid-column: 1;
  min-width: 0;
}

.page-body-pane > .page-body-header {
  grid-row: 1;
}

.page-body-pane > .page-body-main {
  grid-row: 2;
}

.page-body-pane > .page-body-footer {
  grid-row: 3;
}

.page-body-aside-pane {
  grid-column: 2;
  grid-row: 1 / 4;
  margin: calc(-1 * var(--drawer-body-padding-top, 0px)) calc(-1 * var(--drawer-body-padding-inline, 0px))
    calc(-1 * var(--drawer-body-padding-bottom, 0px)) 0;
}

.page-body-aside-pane > .page-body-aside-content {
  position: sticky;
  top: calc(-1 * var(--drawer-body-padding-top, 0px));
  padding: var(--drawer-body-padding-top, 0px) var(--space-4) var(--space-4);
}
</style>
