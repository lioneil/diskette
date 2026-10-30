<template>
  <div class="dk-markdown-window"><slot /></div>
</template>

<style scoped>
/* A note that reads like rendered Markdown text, in the dim color of a placeholder */
.dk-markdown-window {
  font-size: var(--fs-ui);
  line-height: 1.6;
  color: var(--text-dim);
  overflow-wrap: anywhere;
}
.dk-markdown-window :deep(code) {
  font-family: var(--font-mono);
  font-size: 0.86em;
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 5px;
  padding: 0 4px;
}
</style>
