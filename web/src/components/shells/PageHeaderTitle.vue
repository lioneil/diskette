<script setup>
/**
 * A page's heading, drawn as the page's `h1`.
 */
</script>

<template>
  <h1 class="page-header-title"><slot /></h1>
</template>

<style scoped>
.page-header-title {
  margin: 0;
  font-size: 22px;
  line-height: 1.1;
  white-space: nowrap;
  color: var(--text);
}

@media (max-width: 760px) {
  .page-header-title {
    font-size: var(--fs-title-sm);
  }
}
</style>
