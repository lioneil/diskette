<script setup>
import Flex from '@/components/containers/Flex.vue';
import Toolbar from '@/components/containers/Toolbar.vue';

/**
 * The bar under the app bar: a page's title and its tools in one row.
 */
const props = defineProps({
  /** The page's heading. */
  title: { type: String, required: true },
  /** Full spans the main area; container limits the row to the page column. */
  width: { type: String, default: 'full' },
  /** Keeps the bar at the top of its scroller. */
  sticky: { type: Boolean, default: false },
  /** Lets the title and the tools wrap onto further lines when the row is too narrow. */
  wrap: { type: Boolean, default: false },
});
</script>

<template>
  <Toolbar
    tag="header"
    bg-color="surface"
    density="default"
    :class="['page-header', { 'page-header-container': width === 'container', 'page-header-sticky': sticky }]"
  >
    <Flex align="center" gap="default" :wrap="props.wrap" class="page-header-row">
      <h1 class="page-header-title">{{ title }}</h1>
      <slot />
    </Flex>
  </Toolbar>
</template>

<style scoped>
.page-header {
  flex-shrink: 0;
}
.page-header-row {
  flex: 1;
  min-width: 0;
}
.page-header-title {
  margin: 0;
  font-size: 22px;
  line-height: 1.1;
  white-space: nowrap;
  color: var(--text);
}

/* The row takes the page column's width and edges, so the title lines up with the cards below */
.page-header.page-header-container {
  padding-left: 0;
  padding-right: 0;
}
.page-header-container .page-header-row {
  max-width: 880px;
  margin: 0 auto;
  padding: 0 22px;
  box-sizing: border-box;
}

/* Above the rows, below menus, dialogs and the ticket drawer */
.page-header-sticky {
  position: sticky;
  top: 0;
  z-index: 3;
}

/* The doubled classes in these selectors outrank the padding Toolbar sets on its density classes */
@media (max-width: 760px) {
  .page-header.page-header {
    padding: 10px 14px;
  }
  .page-header-title {
    font-size: var(--fs-title-sm);
  }
  .page-header.page-header-container {
    padding-left: 0;
    padding-right: 0;
  }
  .page-header-container .page-header-row {
    padding: 0 16px;
  }
}
</style>
