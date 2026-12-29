<script setup>
import Block from '@/components/containers/Block.vue';
import Grid from '@/components/containers/Grid.vue';
import List from '@/components/containers/List.vue';
import ListItem from '@/components/containers/ListItem.vue';
import Sheet from '@/components/containers/Sheet.vue';
import { useItems } from '@/composables/useItems.js';
import { makeItemsProps } from '@/props/makeItemsProps.js';

/** The tickets a confirm dialog lists: a code, a title and the points, one row each in a scrolling panel. */
const props = defineProps({
  ...makeItemsProps({
    /** The rows, each with the ticket's `code`, its `title` and its `points`. */
    items: () => /** @type {{ code: string, title: string, points?: number | null }[]} */ ([]),
    /** The key of an item that holds its code, also each row's key. */
    itemValue: 'code',
  }),
  /** A CSS length; the panel scrolls when its rows are taller. */
  maxHeight: { type: String, default: '320px' },
});

const rows = useItems(props);

defineOptions({ inheritAttrs: false });
</script>

<template>
  <Sheet
    :class="['confirm-dialog-items', $attrs.class]"
    :style="{ maxHeight: props.maxHeight }"
    bg-color="surface-2"
    border
    rounded="small"
  >
    <List :aria-label="$attrs['aria-label']">
      <ListItem v-for="row in rows" :key="row.value">
        <!-- A long code, such as a page's path, wraps within its share and leaves the rest to the title. -->
        <Grid class="confirm-dialog-items-row" gap="small" template="fit-content(45%) minmax(0, 1fr) auto">
          <small class="confirm-dialog-items-code">{{ row.value }}</small>
          <Block class="confirm-dialog-items-title" tag="span">{{ row.title }}</Block>
          <small class="confirm-dialog-items-points">{{ row.raw.points ? `${row.raw.points} pts` : '' }}</small>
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
.confirm-dialog-items-code,
.confirm-dialog-items-title {
  overflow-wrap: anywhere;
}
</style>
