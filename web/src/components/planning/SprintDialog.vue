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
      <Modal v-if="isOpen" :title="title" :max-width="440" @close="close">
        <ConflictNotice
          v-if="conflict"
          :code="code"
          state="conflict"
          @copy="copyMine"
          @take="takeTheirs"
          @keep="keepMine"
        />
        <ModalBody tag="form" @submit.prevent="submit">
          <Flex direction="column">
            <TextField
              v-model="form.name"
              label="Name"
              required
              autofocus
              autocomplete="off"
              :error-messages="error"
              @commit="submit"
            />
            <Grid :columns="2" gap="default">
              <TextField
                v-model="form.start"
                label="Start"
                type="date"
                :required="isStartRequired"
                :error-messages="startError"
                :disabled="isStartLocked"
                @commit="submit"
              />
              <TextField
                v-model="form.end"
                label="End"
                type="date"
                :required="isEndRequired"
                :error-messages="endError"
                :disabled="isEndLocked"
                @commit="submit"
              />
            </Grid>
            <TextArea v-model="form.goal" label="Goal" rows="3" hide-details />
          </Flex>
        </ModalBody>
        <ModalFooter>
          <Button @click="close">Cancel</Button>
          <Button color="primary" variant="solid" :disabled="isBusy" @click="submit">Save</Button>
        </ModalFooter>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>
