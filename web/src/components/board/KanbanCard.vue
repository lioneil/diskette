<script setup>
import { computed } from 'vue';
import IconFileText from '@/components/icons/IconFileText.vue';
import IconMessageSquare from '@/components/icons/IconMessageSquare.vue';
import IconTimer from '@/components/icons/IconTimer.vue';
import Avatar from '@/components/controls/Avatar.vue';
import PriorityMark from '@/components/ticket/PriorityMark.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import { useFormat } from '@/composables/useFormat.js';
import { useLabels } from '@/composables/useLabels.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

const props = defineProps({ ticket: { type: Object, required: true } });

const { code } = useTicketRoute();
const { count } = useFormat();
const { labelClass } = useLabels();

const selected = computed(() => code.value === props.ticket.code);
</script>

<template>
  <div role="listitem" :data-code="ticket.code">
    <router-link :to="`/board/${ticket.code}`" class="kcard" :class="{ selected }" :data-code="ticket.code">
      <div class="k-top">
        <TypeGlyph :type="ticket.type" />
        <span>{{ ticket.code }}</span>
        <span class="grow"></span>
        <span v-if="ticket.points" class="base-tag" :title="`${ticket.points} points`">{{ ticket.points }}</span>
      </div>
      <p class="k-title">{{ ticket.title }}</p>
      <div v-if="ticket.labels?.length" class="k-labels">
        <span v-for="l in ticket.labels" :key="l" :class="['label', labelClass(l)]">{{ l }}</span>
      </div>
      <div class="k-meta">
        <PriorityMark :level="ticket.priority" :label="ticket.priority" />
        <span v-if="ticket.sprint" class="dk-sprint"><IconTimer />{{ ticket.sprint }}</span>
        <span v-if="ticket.comment_count" :title="count(ticket.comment_count, 'comment')">
          <IconMessageSquare aria-hidden="true" /><span aria-hidden="true">{{ ticket.comment_count }}</span>
          <span class="sr-only">{{ count(ticket.comment_count, 'comment') }}</span>
        </span>
        <span v-if="ticket.doc_count" :title="count(ticket.doc_count, 'document')">
          <IconFileText aria-hidden="true" /><span aria-hidden="true">{{ ticket.doc_count }}</span>
          <span class="sr-only">{{ count(ticket.doc_count, 'document') }}</span>
        </span>
        <span class="grow"></span>
        <Avatar v-if="ticket.assignee" :handle="ticket.assignee" />
      </div>
    </router-link>
  </div>
</template>

<style scoped>
.dk-board-wrap .kcard {
  cursor: pointer;
  color: inherit;
  text-decoration: none;
}
.k-meta .dk-sprint {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* The priority icon is 14px on a card */
.k-meta {
  --priority-size: 14px;
}
</style>
