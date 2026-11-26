<script setup>
import { useTemplateRef } from 'vue';
import CardHeader from '@/components/containers/CardHeader.vue';
import Button from '@/components/controls/Button.vue';
import Badge from '@/components/feedback/Badge.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import SearchHeader from '@/components/shells/SearchHeader.vue';
import { useMeta } from '@/composables/useMeta.js';

/**
 * The header row of the Epics card: its title and the number of epics, a search button that opens a search field over
 * them, the New epic button for a writer, and an `actions` slot after them.
 */
const props = defineProps({
  /** The page's state: `loading`, `error`, `empty` or `ready`. The count and New epic show once it has loaded. */
  state: {
    type: /** @type {import('vue').PropType<'loading' | 'error' | 'empty' | 'ready'>} */ (String),
    required: true,
  },
  /** The number of epics the project has. */
  count: { type: Number, default: 0 },
  /** Whether the card has epics to search; the search button shows only then. */
  canSearch: { type: Boolean, default: false },
});

/**
 * New epic was pressed.
 *
 * @type {(e: 'new') => void}
 */
const emit = defineEmits(['new']);

/** The text the epics are searched by. */
const query = defineModel({ type: String, default: '' });

const search = useTemplateRef('search');

// The search header, for a card that opens its field.
defineExpose({ search });

const { canWrite } = useMeta();
</script>

<template>
  <CardHeader class="epics-header">
    <SearchHeader
      ref="search"
      v-model="query"
      aria-label="Search epics"
      shortcut="Shift+F"
      :hide-button="!props.canSearch"
    >
      <h2 class="epics-header-title">Epics</h2>
      <Badge v-if="props.state !== 'loading' && props.state !== 'error'" data-epics-count>{{
        String(props.count)
      }}</Badge>
      <template #append>
        <Button
          v-if="canWrite && props.state !== 'loading' && props.state !== 'error'"
          icon
          aria-label="New epic"
          aria-keyshortcuts="Shift+N"
          title="New epic"
          data-epics-new
          @click="emit('new')"
        >
          <IconPlus size="default" />
        </Button>
      </template>
    </SearchHeader>
    <slot name="actions" />
  </CardHeader>
</template>

<style scoped>
.epics-header {
  padding: 12px 12px 12px 16px;
}

.epics-header-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: var(--fs-title-sm);
  font-weight: 600;
  line-height: 1.2;
  color: var(--heading);
}
</style>
