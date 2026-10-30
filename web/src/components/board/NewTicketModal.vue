<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Button from '@/components/controls/Button.vue';
import DropMenu from '@/components/controls/DropMenu.vue';
import Modal from '@/components/controls/Modal.vue';
import TextField from '@/components/controls/TextField.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useNewTicket } from '@/composables/useNewTicket.js';

const { columnDot } = useBoard();
const { isOpen, title, column, form, error, pointsError, busy, menus, chosen, pick, close, submit } = useNewTicket();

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
      <Modal v-if="isOpen" :title="title" backdrop-class="dk-dialog" @close="close">
        <div class="dialog-body dk-form">
          <TextField v-model="form.title" label="Title" :error="error" autocomplete="off" autofocus @commit="submit" />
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
                :error="pointsError"
                @commit="submit"
              />
              <div v-else class="field">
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
                      <span class="dk-select-text">{{ chosen(s.field) }}</span>
                    </Button>
                  </template>
                </DropMenu>
              </div>
            </template>
          </div>
        </div>
        <template #foot>
          <Button @click="close">Cancel</Button>
          <Button variant="primary" :disabled="busy" @click="submit">Create</Button>
        </template>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
.dk-dialog :deep(.dialog) {
  max-width: 440px;
  max-height: calc(100dvh - 40px);
}
.dk-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
  overflow-y: auto;
  padding: 2px;
  margin: -2px;
}
.dk-form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.dk-form .select {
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
  .dk-form .input,
  .dk-form .select {
    font-size: 16px;
  }
  .backdrop.dk-dialog {
    align-items: flex-end;
    padding: 0;
  }
  .dk-dialog :deep(.dialog) {
    max-width: none;
    border-radius: var(--radius-dialog) var(--radius-dialog) 0 0;
    padding-bottom: calc(22px + env(safe-area-inset-bottom));
  }
}
</style>
