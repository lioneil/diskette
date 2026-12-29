<script setup>
import { useId, useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import List from '@/components/containers/List.vue';
import ListItem from '@/components/containers/ListItem.vue';
import Button from '@/components/controls/Button.vue';
import Divider from '@/components/display/Divider.vue';
import SectionLabel from '@/components/display/SectionLabel.vue';
import EmptyMessage from '@/components/feedback/EmptyMessage.vue';
import SkeletonLines from '@/components/feedback/SkeletonLines.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import IconFileText from '@/components/icons/IconFileText.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useWikiBacklinks } from '@/composables/useWikiBacklinks.js';

/** The pages and tickets that link to a wiki page, in a section under its text that can be closed. */
const props = defineProps({
  /** The path of the page. */
  page: { type: String, required: true },
});

/** @type {import('vue').Ref<{ $el: HTMLElement } | null>} */
const section = useTemplateRef('section');
const { items, state, isOpen, toggle, retry, opened } = useWikiBacklinks(
  () => props.page,
  useComponentElement(section),
);
const bodyId = useId();
</script>

<template>
  <Block ref="section" aria-label="Backlinks" class="wiki-backlinks" data-component="WikiBacklinks" tag="section">
    <Divider />
    <SectionLabel class="wiki-backlinks-heading" tag="h2">
      <Button
        :aria-controls="isOpen ? bodyId : undefined"
        :aria-expanded="isOpen"
        class="wiki-backlinks-toggle"
        unstyled
        @click="toggle"
      >
        <IconChevronDown class="wiki-backlinks-chevron" size="small" />
        {{ state === 'ready' ? `Backlinks, ${items.length}` : 'Backlinks' }}
      </Button>
    </SectionLabel>
    <Block v-if="isOpen" :id="bodyId" class="wiki-backlinks-body">
      <SkeletonLines v-if="state === 'loading'" :widths="['70%', '55%']" aria-hidden="true" />
      <Flex v-else-if="state === 'error'" align="center" gap="small" wrap>
        <EmptyMessage>Backlinks are unavailable</EmptyMessage>
        <Button size="small" variant="solid" @click="retry">Retry</Button>
      </Flex>
      <EmptyMessage v-else-if="!items.length">No pages or tickets link here</EmptyMessage>
      <List v-else>
        <ListItem v-for="row in items" :key="row.key">
          <!-- A ticket's address is this page's with a query, which the router would mark as the current page. -->
          <Button
            :aria-label="row.label"
            :to="row.to"
            aria-current-value="false"
            class="wiki-backlinks-row"
            unstyled
            @click="opened($event.currentTarget, row.code)"
          >
            <TypeGlyph v-if="row.code" :ticket-type="row.ticketType" />
            <IconFileText v-else class="wiki-backlinks-icon" size="small" />
            <Block class="wiki-backlinks-text" tag="span">
              <Block v-if="row.code" class="wiki-backlinks-code" tag="span">{{ row.code }}</Block>
              {{ row.title }}
              <Block v-if="row.path" class="wiki-backlinks-path" tag="span">{{ row.path }}</Block>
            </Block>
          </Button>
        </ListItem>
      </List>
    </Block>
  </Block>
</template>

<style scoped>
.wiki-backlinks {
  margin-top: 36px;
}

.wiki-backlinks-heading {
  margin: var(--space-3) 0 var(--space-1);
}

.wiki-backlinks-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 28px;
  margin-left: -6px;
  padding: 2px 6px;
  border: 0;
  border-radius: var(--radius-control);
  background: none;
  font: inherit;
  letter-spacing: inherit;
  text-transform: inherit;
  color: inherit;
  cursor: pointer;
}

.wiki-backlinks-toggle:hover {
  background: var(--hover);
}

.wiki-backlinks-toggle[aria-expanded='false'] .wiki-backlinks-chevron {
  transform: rotate(-90deg);
}

/* The height of the loading lines, so no answer is shorter than they are and a page scrolled to its end stays put */
.wiki-backlinks-body {
  min-height: 30px;
}

.wiki-backlinks-row {
  display: flex;
  gap: var(--space-2);
  margin: 0 -8px;
  padding: 6px 8px;
  border-radius: var(--radius-control);
  color: var(--text);
  font-size: var(--fs-md);
  line-height: 1.4;
  text-decoration: none;
}

.wiki-backlinks-row:hover {
  background: var(--hover);
}

/* The icon stays by the first line of a title that wraps */
.wiki-backlinks-row > :first-child {
  flex-shrink: 0;
  margin-top: 0.15em;
}

.wiki-backlinks-icon {
  color: var(--text-dim);
}

.wiki-backlinks-text {
  min-width: 0;
  overflow-wrap: anywhere;
}

.wiki-backlinks-code {
  margin-right: var(--space-1);
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}

.wiki-backlinks-path {
  display: block;
  color: var(--text-dim);
  font-size: var(--fs-sm);
}
</style>
