<script setup>
import { computed, useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';

/**
 * The scrolling body of a drawer. It takes the room the header leaves and scrolls on its own. `reading` gives it the
 * wide margins of a document, and `indent` makes room at the left for the outline rail.
 */
const props = defineProps({
  /** Whether it is a reading surface, with the wider margins and a steady scrollbar gutter. */
  reading: { type: Boolean, default: false },
  /** Whether it leaves room at the left edge for the outline rail. */
  indent: { type: Boolean, default: false },
});

/** @type {import('vue').ShallowRef<{ $el: HTMLElement } | null>} */
const block = useTemplateRef('block');
const scroller = computed(() => block.value?.$el ?? null);

defineExpose({ scroller });
</script>

<template>
  <Block
    ref="block"
    :class="['drawer-body', { 'drawer-body-reading': props.reading, 'drawer-body-indent': props.indent }]"
  >
    <slot />
  </Block>
</template>

<style scoped>
.drawer-body {
  --drawer-body-padding-top: 16px;
  --drawer-body-padding-inline: 22px;
  --drawer-body-padding-bottom: 28px;
  flex: 1;
  overflow-y: auto;
  padding: var(--drawer-body-padding-top) var(--drawer-body-padding-inline) var(--drawer-body-padding-bottom);
}

.drawer-body-reading {
  --drawer-body-padding-top: 30px;
  --drawer-body-padding-inline: clamp(22px, 6%, 40px);
  --drawer-body-padding-bottom: 56px;
  padding: var(--drawer-body-padding-top) var(--drawer-body-padding-inline) var(--drawer-body-padding-bottom);
  scrollbar-gutter: stable;
}

.drawer-body-indent {
  padding-left: 34px;
}

.drawer-body-reading.drawer-body-indent {
  padding-left: max(34px, clamp(22px, 6%, 40px));
}

@media (max-width: 760px) {
  .drawer-body {
    --drawer-body-padding-top: 14px;
    --drawer-body-padding-inline: 18px;
    --drawer-body-padding-bottom: calc(24px + env(safe-area-inset-bottom));
    padding: var(--drawer-body-padding-top) var(--drawer-body-padding-inline) var(--drawer-body-padding-bottom);
  }

  .drawer-body-reading {
    --drawer-body-padding-top: 18px;
    --drawer-body-padding-inline: 18px;
    --drawer-body-padding-bottom: calc(28px + env(safe-area-inset-bottom));
    padding: var(--drawer-body-padding-top) var(--drawer-body-padding-inline) var(--drawer-body-padding-bottom);
  }

  .drawer-body-indent {
    padding-left: 34px;
  }

  .drawer-body-reading.drawer-body-indent {
    padding-left: max(34px, clamp(22px, 6%, 40px));
  }
}
</style>
