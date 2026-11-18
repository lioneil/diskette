<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Flex from '@/components/containers/Flex.vue';
import Grid from '@/components/containers/Grid.vue';
import Modal from '@/components/containers/Modal.vue';
import ModalBody from '@/components/containers/ModalBody.vue';
import ModalFooter from '@/components/containers/ModalFooter.vue';
import Button from '@/components/controls/Button.vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import ControlLabel from '@/components/controls/ControlLabel.vue';
import SelectButton from '@/components/controls/SelectButton.vue';
import TextField from '@/components/controls/TextField.vue';
import PriorityMark from '@/components/ticket/PriorityMark.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import StatusDot from '@/components/feedback/StatusDot.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useNewTicketModal } from '@/composables/useNewTicketModal.js';

/**
 * The dialog that files a ticket: a title, then its type, priority, lane, assignee, points, sprint and epic.
 */
const { columnDot } = useBoard();
const { isOpen, title, column, form, error, pointsError, isBusy, menus, chosen, pick, isDisabled, close, submit } =
  useNewTicketModal();

// The fields under the title in the order they read and Tab, two to a row where the mockup pairs them.
const rows = [
  [
    { field: 'type', label: 'Type' },
    { field: 'priority', label: 'Priority' },
  ],
  [
    { field: 'lane', label: 'Lane' },
    { field: 'assignee', label: 'Assignee' },
  ],
  [{ field: 'points' }, { field: 'sprint', label: 'Sprint' }],
  [{ field: 'parent', label: 'Epic' }],
];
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
              hide-details="auto"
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
                  hide-details="auto"
                  type="number"
                  min="0"
                  step="1"
                  inputmode="numeric"
                  placeholder="None"
                  autocomplete="off"
                  :error-messages="pointsError"
                  @commit="submit"
                />
                <Flex v-else direction="column" gap="x-small">
                  <ControlLabel :id="`nt-${s.field}`" :for="`nt-${s.field}-value`">{{ s.label }}</ControlLabel>
                  <DropMenu
                    :items="menus[s.field]"
                    role="menuitemradio"
                    :keep-open="false"
                    :name="s.label"
                    @pick="pick(s.field, $event)"
                    @step="pick(s.field, $event)"
                  >
                    <template #trigger="{ open, toggle, keys }">
                      <SelectButton
                        :id="`nt-${s.field}-value`"
                        :expanded="open"
                        :value="chosen(s.field)"
                        :disabled="isDisabled(s.field)"
                        :aria-labelledby="`nt-${s.field} nt-${s.field}-value`"
                        @click="toggle"
                        @keydown="keys"
                      >
                        <StatusDot v-if="s.field === 'lane'" :bg-color="columnDot(column)" />
                        <PriorityMark v-else-if="s.field === 'priority'" :level="form.priority" />
                        <TypeGlyph v-else-if="s.field === 'parent'" ticket-type="epic" :disabled="!form.parent" />
                      </SelectButton>
                    </template>
                    <template #type="{ item }"><TypeGlyph :ticket-type="item.type" /></template>
                    <template #priority="{ item }"><PriorityMark :level="item.prio" /></template>
                  </DropMenu>
                </Flex>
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
