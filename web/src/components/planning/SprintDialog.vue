<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Flex from '@/components/containers/Flex.vue';
import Grid from '@/components/containers/Grid.vue';
import Modal from '@/components/containers/Modal.vue';
import ModalBody from '@/components/containers/ModalBody.vue';
import ModalFooter from '@/components/containers/ModalFooter.vue';
import Button from '@/components/controls/Button.vue';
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
  startError,
  endError,
  conflict,
  isBusy,
  isStartLocked,
  isEndLocked,
  isStartRequired,
  isEndRequired,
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
      <Modal v-if="isOpen" :max-width="440" :title="title" @close="close">
        <ConflictNotice
          v-if="conflict"
          :code="code"
          state="conflict"
          @copy="copyMine"
          @keep="keepMine"
          @take="takeTheirs"
        />
        <ModalBody tag="form" @submit.prevent="submit">
          <Flex direction="column">
            <TextField
              v-model="form.name"
              :error-messages="error"
              autocomplete="off"
              autofocus
              label="Name"
              required
              @commit="submit"
            />
            <Grid :columns="2" gap="default">
              <TextField
                v-model="form.start"
                :disabled="isStartLocked"
                :error-messages="startError"
                :required="isStartRequired"
                label="Start"
                type="date"
                @commit="submit"
              />
              <TextField
                v-model="form.end"
                :disabled="isEndLocked"
                :error-messages="endError"
                :required="isEndRequired"
                label="End"
                type="date"
                @commit="submit"
              />
            </Grid>
            <TextArea v-model="form.goal" hide-details label="Goal" rows="3" />
          </Flex>
        </ModalBody>
        <ModalFooter>
          <Button @click="close">Cancel</Button>
          <Button :disabled="isBusy" color="primary" variant="solid" @click="submit">Save</Button>
        </ModalFooter>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>
