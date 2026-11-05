<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Flex from '@/components/containers/Flex.vue';
import Modal from '@/components/containers/Modal.vue';
import ModalBody from '@/components/containers/ModalBody.vue';
import ModalFooter from '@/components/containers/ModalFooter.vue';
import Button from '@/components/controls/Button.vue';
import DropMenu from '@/components/controls/DropMenu.vue';
import TextField from '@/components/controls/TextField.vue';
import PriorityMark from '@/components/ticket/PriorityMark.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useNewTicketModal } from '@/composables/useNewTicketModal.js';

const { columnDot } = useBoard();
const { isOpen, title, column, form, error, pointsError, isBusy, menus, chosen, pick, close, submit } =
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
];
</script>

<template>
  <Teleport to="body">
    <FadeTransition>
      <Modal v-if="isOpen" :title="title" :max-width="440" @close="close">
        <ModalBody tag="form" @submit.prevent="submit">
          <Flex direction="column" gap="default">
            <TextField
              v-model="form.title"
              label="Title"
              required
              :error-messages="error"
              autocomplete="off"
              autofocus
              @commit="submit"
            />
            <div v-for="(row, i) in rows" :key="i" class="dk-form-row">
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
                <div v-else class="field new-ticket-modal-menu-field">
                  <span :id="`nt-${s.field}`" class="field-label">{{ s.label }}</span>
                  <DropMenu
                    :items="menus[s.field]"
                    role="menuitemradio"
                    :keep-open="false"
                    :name="s.label"
                    @pick="pick(s.field, $event)"
                    @step="pick(s.field, $event)"
                  >
                    <template #trigger="{ open, toggle, keys }">
                      <Button
                        :id="`nt-${s.field}-value`"
                        variant="bare"
                        class="select"
                        aria-haspopup="menu"
                        :aria-expanded="open"
                        :aria-labelledby="`nt-${s.field} nt-${s.field}-value`"
                        @click="toggle"
                        @keydown="keys"
                      >
                        <span
                          v-if="s.field === 'lane'"
                          class="status-dot"
                          :style="{ '--dot': columnDot(column) }"
                          aria-hidden="true"
                        ></span>
                        <PriorityMark v-else-if="s.field === 'priority'" :level="form.priority" />
                        <span class="dk-select-text">{{ chosen(s.field) }}</span>
                      </Button>
                    </template>
                    <template #type="{ item }"><TypeGlyph :type="item.type" /></template>
                    <template #priority="{ item }"><PriorityMark :level="item.prio" /></template>
                  </DropMenu>
                </div>
              </template>
            </div>
          </Flex>
        </ModalBody>
        <ModalFooter>
          <Button @click="close">Cancel</Button>
          <Button variant="primary" :disabled="isBusy" @click="submit">Create</Button>
        </ModalFooter>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
.new-ticket-modal-menu-field {
  gap: var(--space-1);
}

.dk-form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.new-ticket-modal-menu-field .select {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-right: 28px;
  text-align: left;
}
.dk-select-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
@media (max-width: 760px) {
  .dk-form-row {
    grid-template-columns: 1fr;
  }
  .new-ticket-modal-menu-field .select {
    font-size: 16px;
  }
}
</style>
