<script setup>
import Block from '@/components/containers/Block.vue';
import Grid from '@/components/containers/Grid.vue';
import List from '@/components/containers/List.vue';
import ListItem from '@/components/containers/ListItem.vue';
import Sheet from '@/components/containers/Sheet.vue';

/** The tickets a confirm dialog lists: a code, a title and the points, one row each in a scrolling panel. */
const props = defineProps({
  /** The rows, each with the ticket's `code`, its `title` and its `points`. */
  items: {
    type: /** @type {import('vue').PropType<{ code: string, title: string, points?: number | null }[]>} */ (Array),
    required: true,
  },
  /** A CSS length; the panel scrolls when its rows are taller. */
  maxHeight: { type: String, default: '320px' },
});

defineOptions({ inheritAttrs: false });
</script>

<template>
  <Sheet
    color="surface-2"
    border
    rounded="small"
    :class="['confirm-dialog-items', $attrs.class]"
    :style="{ maxHeight: props.maxHeight }"
  >
    <List :aria-label="$attrs['aria-label']">
      <ListItem v-for="item in props.items" :key="item.code">
        <Grid template="auto minmax(0, 1fr) auto" gap="small" class="confirm-dialog-items-row">
          <small class="confirm-dialog-items-code">{{ item.code }}</small>
          <Block tag="span" class="confirm-dialog-items-title">{{ item.title }}</Block>
          <small class="confirm-dialog-items-points">{{ item.points ? `${item.points} pts` : '' }}</small>
        </Grid>
      </ListItem>
    </List>
  </Sheet>
</template>

<style scoped>
.confirm-dialog-items {
  padding: 4px;
  overflow-y: auto;
}
.confirm-dialog-items-row {
  align-items: baseline;
  padding: 6px 8px;
  font-size: var(--fs-md);
  color: var(--text);
}
.confirm-dialog-items-code,
.confirm-dialog-items-points {
  font-size: var(--fs-xs);
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}
.confirm-dialog-items-points {
  font-weight: 600;
}
.confirm-dialog-items-title {
  overflow-wrap: anywhere;
}
</style>
