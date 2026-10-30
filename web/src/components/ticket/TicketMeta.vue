<script setup>
import Button from '@/components/controls/Button.vue';
import Avatar from '@/components/controls/Avatar.vue';
import DropMenu from '@/components/controls/DropMenu.vue';
import TextField from '@/components/controls/TextField.vue';
import IconCornerDownRight from '@/components/icons/IconCornerDownRight.vue';
import IconTimer from '@/components/icons/IconTimer.vue';
import IconX from '@/components/icons/IconX.vue';
import TypeGlyph from './TypeGlyph.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useFormat } from '@/composables/useFormat.js';
import { useLabels } from '@/composables/useLabels.js';
import { useTicketFields } from '@/composables/useTicketFields.js';
import { useTicketMeta } from '@/composables/useTicketMeta.js';

// The ticket's fields as a grid. Each value is a glyph in a fixed-width slot, then its text, so
// every row's glyph sits on one line. Where the board may write, every row shows and each field is a control;
// otherwise a row shows only when its field is set.
const props = defineProps({
  ticket: { type: Object, required: true },
  writes: { type: Object, default: null },
});

const { columnDot, columnTitle } = useBoard();
const { formatDate, formatDay, relativeTime, cap } = useFormat();
const { labelClass } = useLabels();
const { prio, parent, stamps } = useTicketMeta(() => props.ticket);
const { canWrite, draft, menus, pick, setPoints, setDue, addLabel, removeLabel } = useTicketFields(
  () => props.ticket,
  props.writes,
);
</script>

<template>
  <dl class="kd-grid">
    <dt>Type</dt>
    <dd>
      <DropMenu
        v-if="canWrite"
        :items="menus.type"
        role="menuitemradio"
        :keep-open="false"
        @pick="pick('type', $event)"
      >
        <template #trigger="{ open, toggle }">
          <Button
            variant="bare"
            class="dk-pick"
            aria-haspopup="menu"
            :aria-expanded="open"
            aria-label="Change type"
            @click="toggle"
          >
            <span class="dk-slot"><TypeGlyph :type="ticket.type" /></span>
            <span class="dk-val">{{ cap(ticket.type) }}</span>
          </Button>
        </template>
      </DropMenu>
      <span v-else class="dk-pick dk-static"
        ><span class="dk-slot"><TypeGlyph :type="ticket.type" /></span
        ><span class="dk-val">{{ cap(ticket.type) }}</span></span
      >
    </dd>

    <template v-if="canWrite || ticket.priority">
      <dt>Priority</dt>
      <dd>
        <DropMenu
          v-if="canWrite"
          :items="menus.priority"
          role="menuitemradio"
          :keep-open="false"
          @pick="pick('priority', $event)"
        >
          <template #trigger="{ open, toggle }">
            <Button
              variant="bare"
              class="dk-pick"
              aria-haspopup="menu"
              :aria-expanded="open"
              aria-label="Change priority"
              @click="toggle"
            >
              <span class="dk-slot"><span :class="['prio', prio, 'dk-sq']" aria-hidden="true"></span></span>
              <span class="dk-val"
                ><span :class="['prio', prio, 'dk-nosq']">{{ ticket.priority }}</span></span
              >
            </Button>
          </template>
        </DropMenu>
        <span v-else class="dk-pick dk-static">
          <span class="dk-slot"><span :class="['prio', prio, 'dk-sq']" aria-hidden="true"></span></span>
          <span class="dk-val"
            ><span :class="['prio', prio, 'dk-nosq']">{{ ticket.priority }}</span></span
          >
        </span>
      </dd>
    </template>

    <dt>Column</dt>
    <dd>
      <DropMenu
        v-if="canWrite"
        :items="menus.column"
        role="menuitemradio"
        :keep-open="false"
        @pick="pick('column', $event)"
      >
        <template #trigger="{ open, toggle }">
          <Button
            variant="bare"
            class="dk-pick"
            aria-haspopup="menu"
            :aria-expanded="open"
            aria-label="Change column"
            @click="toggle"
          >
            <span class="dk-slot"
              ><span class="status-dot" :style="{ '--dot': columnDot(ticket.column) }" aria-hidden="true"></span
            ></span>
            <span class="dk-val">{{ columnTitle(ticket.column) }}</span>
          </Button>
        </template>
      </DropMenu>
      <span v-else class="dk-pick dk-static">
        <span class="dk-slot"
          ><span class="status-dot" :style="{ '--dot': columnDot(ticket.column) }" aria-hidden="true"></span
        ></span>
        <span class="dk-val">{{ columnTitle(ticket.column) }}</span>
      </span>
    </dd>

    <dt>Assignee</dt>
    <dd>
      <DropMenu
        v-if="canWrite"
        :items="menus.assignee"
        role="menuitemradio"
        :keep-open="false"
        @pick="pick('assignee', $event)"
      >
        <template #trigger="{ open, toggle }">
          <Button
            variant="bare"
            class="dk-pick"
            aria-haspopup="menu"
            :aria-expanded="open"
            aria-label="Change assignee"
            @click="toggle"
          >
            <span class="dk-slot">
              <Avatar v-if="ticket.assignee" :handle="ticket.assignee" />
              <Avatar v-else nobody title="Unassigned" />
            </span>
            <span v-if="ticket.assignee" class="dk-val">{{ ticket.assignee }}</span>
            <span v-else class="dk-val dim">Unassigned</span>
          </Button>
        </template>
      </DropMenu>
      <span v-else class="dk-pick dk-static">
        <span class="dk-slot">
          <Avatar v-if="ticket.assignee" :handle="ticket.assignee" />
          <Avatar v-else nobody title="Unassigned" />
        </span>
        <span v-if="ticket.assignee" class="dk-val">{{ ticket.assignee }}</span>
        <span v-else class="dk-val dim">Unassigned</span>
      </span>
    </dd>

    <template v-if="ticket.reporter">
      <dt>Reporter</dt>
      <dd>
        <span class="dk-pick dk-static"
          ><span class="dk-slot"><Avatar :handle="ticket.reporter" /></span
          ><span class="dk-val">{{ ticket.reporter }}</span></span
        >
      </dd>
    </template>

    <template v-if="canWrite">
      <dt>Points</dt>
      <dd>
        <TextField
          v-model="draft.points"
          class="dk-inline dk-points"
          type="number"
          min="0"
          step="1"
          inputmode="numeric"
          placeholder="No points"
          aria-label="Points"
          autocomplete="off"
          @commit="setPoints(draft.points)"
          @blur="setPoints(draft.points)"
        />
      </dd>

      <dt>Sprint</dt>
      <dd>
        <DropMenu :items="menus.sprint" role="menuitemradio" :keep-open="false" @pick="pick('sprint', $event)">
          <template #trigger="{ open, toggle }">
            <Button
              variant="bare"
              class="dk-pick"
              aria-haspopup="menu"
              :aria-expanded="open"
              aria-label="Change sprint"
              @click="toggle"
            >
              <span class="dk-slot"><IconTimer class="s16" /></span>
              <span v-if="ticket.sprint" class="dk-val">{{ ticket.sprint }}</span>
              <span v-else class="dk-val dim">No sprint</span>
            </Button>
          </template>
        </DropMenu>
      </dd>

      <template v-if="ticket.type !== 'epic'">
        <dt>Parent</dt>
        <dd>
          <DropMenu :items="menus.parent" role="menuitemradio" :keep-open="false" @pick="pick('parent', $event)">
            <template #trigger="{ open, toggle }">
              <Button
                variant="bare"
                class="dk-pick"
                aria-haspopup="menu"
                :aria-expanded="open"
                aria-label="Change parent"
                @click="toggle"
              >
                <span class="dk-slot"><IconCornerDownRight class="s16" /></span>
                <span v-if="ticket.parent" class="dk-val"
                  ><span class="dk-code">{{ ticket.parent }}</span
                  ><template v-if="parent"> {{ parent.title }}</template></span
                >
                <span v-else class="dk-val dim">No parent</span>
              </Button>
            </template>
          </DropMenu>
        </dd>
      </template>

      <dt>Labels</dt>
      <dd>
        <div class="dk-labels">
          <span v-for="l in ticket.labels" :key="l" :class="['label', labelClass(l), 'dk-chip']"
            >{{ l
            }}<Button variant="bare" class="dk-chip-x" :aria-label="`Remove the label ${l}`" @click="removeLabel(l)">
              <IconX /></Button
          ></span>
          <TextField
            v-model="draft.label"
            class="dk-inline dk-label-input"
            placeholder="Add label"
            aria-label="Add label"
            autocomplete="off"
            spellcheck="false"
            @commit="addLabel(draft.label)"
            @blur="addLabel(draft.label)"
          />
        </div>
      </dd>

      <dt>Due</dt>
      <dd>
        <TextField
          v-model="draft.due"
          class="dk-inline dk-date"
          type="date"
          aria-label="Due date"
          @commit="setDue(draft.due)"
          @blur="setDue(draft.due)"
        />
      </dd>
    </template>

    <template v-else>
      <template v-if="ticket.points">
        <dt>Points</dt>
        <dd>{{ ticket.points }}</dd>
      </template>

      <template v-if="ticket.sprint">
        <dt>Sprint</dt>
        <dd>{{ ticket.sprint }}</dd>
      </template>

      <template v-if="ticket.parent">
        <dt>Parent</dt>
        <dd>
          <router-link :to="`/board/${ticket.parent}`"
            >{{ ticket.parent }}<template v-if="parent"> {{ parent.title }}</template></router-link
          >
        </dd>
      </template>

      <template v-if="ticket.labels?.length">
        <dt>Labels</dt>
        <dd>
          <span v-for="l in ticket.labels" :key="l" :class="['label', labelClass(l)]">{{ l }}</span>
        </dd>
      </template>

      <template v-if="ticket.due">
        <dt>Due</dt>
        <dd>{{ formatDay(ticket.due) }}</dd>
      </template>
    </template>

    <template v-for="[label, iso] in stamps" :key="label">
      <dt>{{ label }}</dt>
      <dd>
        {{ formatDate(iso) }} <span class="dim">({{ relativeTime(iso) }})</span>
      </dd>
    </template>
  </dl>
</template>

<style scoped>
/* A field value: a plain frame that shows its border on hover and while its menu is open */
.dk-pick {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  max-width: 100%;
  min-height: 30px;
  margin: -4px 0 -4px -9px;
  padding: 3px 8px;
  border: 1px solid transparent;
  border-radius: var(--radius-control);
  background: none;
  color: var(--text);
  font: inherit;
  font-size: var(--fs-md);
}
button.dk-pick {
  cursor: pointer;
  transition:
    border-color var(--dur-instant) var(--ease),
    background var(--dur-instant) var(--ease);
}
button.dk-pick:hover,
button.dk-pick[aria-expanded='true'] {
  border-color: var(--border-strong);
  background: var(--surface);
}
button.dk-pick[aria-expanded='true'] {
  border-color: var(--accent);
}
.dk-pick .dim {
  color: var(--text-dim);
}
.dk-slot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  flex-shrink: 0;
}
.dk-slot .dk-type :deep(.i) {
  width: 16px;
  height: 16px;
}
.dk-slot .status-dot {
  width: 9px;
  height: 9px;
}
.dk-val {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.prio.dk-sq {
  gap: 0;
}
.prio.dk-nosq::before {
  display: none;
}

/* Fields typed in place: an input without a frame that shows its border on hover and focus */
:deep(.input.dk-inline) {
  min-height: 30px;
  margin: -4px 0 -4px -9px;
  padding: 3px 8px;
  border: 1px solid transparent;
  border-radius: var(--radius-control);
  background: none;
  box-shadow: none;
  color: var(--text);
  font: inherit;
  font-size: var(--fs-md);
  transition:
    border-color var(--dur-instant) var(--ease),
    background var(--dur-instant) var(--ease);
}
:deep(.input.dk-inline:hover) {
  border-color: var(--border-strong);
  background: var(--surface);
}
:deep(.input.dk-inline:focus),
:deep(.input.dk-inline:focus-visible) {
  border-color: var(--accent);
  background: var(--surface);
  outline: var(--focus-width) solid var(--accent);
  outline-offset: 0;
}
:deep(.input.dk-points) {
  width: 120px;
}
:deep(.input.dk-date) {
  width: 150px;
}
:deep(.input.dk-label-input) {
  width: 110px;
  margin-left: -3px;
}
.dk-labels {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 6px;
}
.dk-chip {
  height: 22px;
  gap: 2px;
  padding-right: 2px;
}
.dk-chip-x {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: none;
  color: inherit;
  cursor: pointer;
  opacity: 0.7;
}
.dk-chip-x:hover,
.dk-chip-x:focus-visible {
  opacity: 1;
  background: color-mix(in srgb, currentColor 16%, transparent);
}
.dk-chip-x :deep(.i) {
  width: 12px;
  height: 12px;
}
</style>
