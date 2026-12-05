<script setup>
import { computed } from 'vue';
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Flex from '@/components/containers/Flex.vue';
import Grid from '@/components/containers/Grid.vue';
import Modal from '@/components/containers/Modal.vue';
import ModalBody from '@/components/containers/ModalBody.vue';
import ModalFooter from '@/components/containers/ModalFooter.vue';
import Button from '@/components/controls/Button.vue';
import SelectField from '@/components/controls/SelectField.vue';
import TextField from '@/components/controls/TextField.vue';
import PriorityMark from '@/components/ticket/PriorityMark.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import StatusDot from '@/components/feedback/StatusDot.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useNewTicketModal } from '@/composables/useNewTicketModal.js';
import { useSprintsSetting } from '@/composables/useSprintsSetting.js';

/**
 * The dialog that files a ticket: a title, then its type, priority, lane, assignee, points, sprint, epic and, when the
 * project has several keys, the key. The sprint field shows only while the project uses sprints, and Points then has
 * its row to itself.
 */
const { columnDot } = useBoard();
const {
  isOpen,
  title,
  column,
  form,
  error,
  pointsError,
  isBusy,
  menus,
  hasSeveralKeys,
  chosen,
  pick,
  isDisabled,
  close,
  submit,
} = useNewTicketModal();
const { isUsingSprints } = useSprintsSetting();

// The fields under the title in the order they read and Tab, two to a row where the mockup pairs them. With one key
// there is nothing to pick, so the Key field is left out and Epic keeps its row to itself. Points keeps its row to
// itself while sprints are off.
const rows = computed(() => [
  [
    { field: 'type', label: 'Type' },
    { field: 'priority', label: 'Priority' },
  ],
  [
    { field: 'lane', label: 'Lane' },
    { field: 'assignee', label: 'Assignee', search: 'Search assignees' },
  ],
  [{ field: 'points' }, ...(isUsingSprints.value ? [{ field: 'sprint', label: 'Sprint' }] : [])],
  [
    { field: 'parent', label: 'Epic', search: 'Search epics' },
    ...(hasSeveralKeys.value ? [{ field: 'key', label: 'Key' }] : []),
  ],
]);
</script>

<template>
  <Teleport to="body">
    <FadeTransition>
      <Modal v-if="isOpen" :title="title" :max-width="440" @close="close">
        <ModalBody tag="form" @submit.prevent="submit">
          <Flex direction="column">
            <TextField
              v-model="form.title"
              label="Title"
              required
              :error-messages="error"
              autocomplete="off"
              autofocus
              @commit="submit"
            />
            <Grid
              v-for="(row, i) in rows"
              :key="i"
              :columns="row.length === 1 ? 1 : 2"
              phone-template="1fr"
              gap="default"
            >
              <template v-for="s in row" :key="s.field">
                <TextField
                  v-if="s.field === 'points'"
                  v-model="form.points"
                  label="Points"
                  type="number"
                  min="0"
                  step="1"
                  inputmode="numeric"
                  placeholder="None"
                  autocomplete="off"
                  :error-messages="pointsError"
                  @commit="submit"
                />
                <SelectField
                  v-else
                  :id="`nt-${s.field}-value`"
                  :label="s.label"
                  :name="s.label"
                  :items="menus[s.field]"
                  :searchable="!!s.search"
                  :search-aria-label="s.search"
                  :value="chosen(s.field)"
                  :disabled="isDisabled(s.field)"
                  @pick="pick(s.field, $event)"
                  @step="pick(s.field, $event)"
                >
                  <template #prepend>
                    <StatusDot v-if="s.field === 'lane'" :bg-color="columnDot(column)" />
                    <PriorityMark v-else-if="s.field === 'priority'" :level="form.priority" />
                    <TypeGlyph v-else-if="s.field === 'parent'" ticket-type="epic" :disabled="!form.parent" />
                  </template>
                  <template #type="{ item }"><TypeGlyph :ticket-type="item.type" /></template>
                  <template #priority="{ item }"><PriorityMark :level="item.prio" /></template>
                </SelectField>
              </template>
            </Grid>
          </Flex>
        </ModalBody>
        <ModalFooter>
          <Button @click="close">Cancel</Button>
          <Button color="primary" variant="solid" :disabled="isBusy" @click="submit">Create</Button>
        </ModalFooter>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>
