<script setup>
/**
 * The bar under the app bar: a page's title and its tools in one row.
 *
 * @typedef {Object} Props
 * @property {string} title - The page's heading.
 * @property {'full' | 'container'} [width] - Full spans the main area; container limits the row to the page column.
 * @property {boolean} [sticky] - Keeps the bar at the top of its scroller.
 */

/** @type {Props} */
defineProps({
  title: { type: String, required: true },
  width: { type: String, default: 'full' },
  sticky: { type: Boolean, default: false },
});
</script>

<template>
  <header
    class="dk-page-header"
    :class="{ 'dk-page-header-container': width === 'container', 'dk-page-header-sticky': sticky }"
  >
    <div class="dk-page-header-row">
      <h1>{{ title }}</h1>
      <slot />
    </div>
  </header>
</template>

<style scoped>
/* The bar under the app bar: the page's title and its tools in one row */
.dk-page-header {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  min-width: 0;
  min-height: 55px;
  padding: 8px 22px;
  box-sizing: border-box;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
}
.dk-page-header-row {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px 12px;
  min-width: 0;
}
.dk-page-header h1 {
  margin: 0;
  font-size: 22px;
  line-height: 1.1;
  white-space: nowrap;
  color: var(--text);
}

/* The row takes the page column's width and edges, so the title lines up with the cards below */
.dk-page-header-container {
  padding-left: 0;
  padding-right: 0;
}
.dk-page-header-container .dk-page-header-row {
  max-width: 880px;
  margin: 0 auto;
  padding: 0 22px;
  box-sizing: border-box;
}

/* Above the rows, below menus, dialogs and the ticket drawer */
.dk-page-header-sticky {
  position: sticky;
  top: 0;
  z-index: 3;
}

@media (max-width: 760px) {
  .dk-page-header {
    padding: 10px 14px;
  }
  .dk-page-header h1 {
    font-size: var(--fs-title-sm);
  }
  .dk-page-header-container {
    padding-left: 0;
    padding-right: 0;
  }
  .dk-page-header-container .dk-page-header-row {
    padding: 0 16px;
  }
}
</style>
