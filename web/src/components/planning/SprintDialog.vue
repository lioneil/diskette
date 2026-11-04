<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Button from '@/components/controls/Button.vue';
import Modal from '@/components/controls/Modal.vue';
import TextArea from '@/components/controls/TextArea.vue';
import TextField from '@/components/controls/TextField.vue';
import ConflictNotice from '@/components/ticket/ConflictNotice.vue';
import { useSprintDialog } from '@/composables/useSprintDialog.js';

/**
 * The dialog that plans a sprint or edits one: name (required), start and end dates, and goal. Enter in a one-line
 * field saves. A change made elsewhere since the dialog opened shows the conflict notice and keeps the typed values.
 */

const {
  isOpen,
  title,
  code,
  form,
  error,
  conflict,
  isBusy,
  startLocked,
  endLocked,
  endRequired,
  close,
  submit,
  takeTheirs,
  keepMine,
  copyMine,
} = useSprintDialog();
</script>

<template>
  <Teleport to="body">
    <FadeTransition>
      <Modal v-if="isOpen" :title="title" :max-width="440" @close="close">
        <ConflictNotice
          v-if="conflict"
          :code="code"
          state="conflict"
          @copy="copyMine"
          @take="takeTheirs"
          @keep="keepMine"
        />
        <form class="dialog-body dk-sprint-form" @submit.prevent="submit">
          <TextField
            v-model="form.name"
            label="Name"
            required
            autofocus
            autocomplete="off"
            :error-messages="error"
            @commit="submit"
          />
          <div class="dk-sprint-form-dates">
            <TextField v-model="form.start" label="Start" type="date" :disabled="startLocked" @commit="submit" />
            <TextField
              v-model="form.end"
              label="End"
              type="date"
              :required="endRequired"
              :disabled="endLocked"
              @commit="submit"
            />
          </div>
          <TextArea v-model="form.goal" label="Goal" rows="3" />
        </form>
        <template #foot>
          <Button @click="close">Cancel</Button>
          <Button variant="primary" :disabled="isBusy" @click="submit">Save</Button>
        </template>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
.dk-sprint-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
  overflow-y: auto;
  padding: 2px;
  margin: -2px;
}
.dk-sprint-form-dates {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
@media (max-width: 760px) {
  .dk-sprint-form :deep(.input),
  .dk-sprint-form :deep(.textarea) {
    font-size: 16px;
  }
}
</style>
