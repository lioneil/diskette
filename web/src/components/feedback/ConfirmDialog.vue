<script setup>
import { useId } from 'vue';
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Grid from '@/components/containers/Grid.vue';
import Modal from '@/components/containers/Modal.vue';
import ModalFooter from '@/components/containers/ModalFooter.vue';
import ModalHeader from '@/components/containers/ModalHeader.vue';
import Sheet from '@/components/containers/Sheet.vue';
import Button from '@/components/controls/Button.vue';
import TextField from '@/components/controls/TextField.vue';
import Badge from '@/components/feedback/Badge.vue';
import ConfirmDialogItems from '@/components/feedback/ConfirmDialogItems.vue';
import EmptyMessage from '@/components/feedback/EmptyMessage.vue';
import { useConfirmDialog } from '@/composables/useConfirmDialog.js';

// The app's one confirm dialog, driven by useConfirmDialog. The cancel button takes the focus unless a typed field
// is shown.
const { request, typedText, isOpen, ready, confirm, cancel } = useConfirmDialog();
const messageId = useId();
</script>

<template>
  <Teleport to="body">
    <FadeTransition>
      <Modal
        v-if="isOpen"
        :title="request.art ? '' : request.title"
        :aria-label="request.art ? request.title : undefined"
        :closable="false"
        :flush="false"
        :content-class="request.art ? ['confirm-dialog-art'] : []"
        :aria-describedby="messageId"
        @close="cancel"
      >
        <ModalHeader v-if="request.art">
          <Flex direction="column" align="center" gap="default" class="confirm-dialog-hero">
            <component :is="request.art" class="confirm-dialog-art-image" />
            <h2 class="confirm-dialog-title">{{ request.title }}</h2>
            <p :id="messageId">{{ request.message }}</p>
          </Flex>
        </ModalHeader>
        <Sheet
          v-if="request.subject"
          tag="section"
          bg-color="surface-2"
          border
          rounded="small"
          :aria-label="request.subject.name"
          class="confirm-dialog-subject"
        >
          <h3>{{ request.subject.name }}</h3>
          <Flex wrap gap="x-small" class="confirm-dialog-badges">
            <Badge v-for="badge in request.subject.badges" :key="badge">{{ badge }}</Badge>
          </Flex>
          <p v-if="request.subject.text" class="confirm-dialog-goal">{{ request.subject.text }}</p>
          <Grid
            tag="dl"
            :columns="3"
            phone-template="repeat(2, minmax(0, 1fr))"
            gap="default"
            class="confirm-dialog-facts"
          >
            <Block v-for="fact in request.subject.facts" :key="fact.label">
              <dt>{{ fact.label }}</dt>
              <dd>
                {{ fact.value }}<small v-if="fact.note">{{ fact.note }}</small>
              </dd>
            </Block>
          </Grid>
          <ConfirmDialogItems
            v-if="request.items.length"
            :items="request.items"
            max-height="168px"
            :aria-label="request.subject.listLabel"
            class="confirm-dialog-subject-items"
          />
          <EmptyMessage v-else class="confirm-dialog-none">{{ request.subject.empty }}</EmptyMessage>
        </Sheet>
        <ConfirmDialogItems
          v-else-if="request.items.length"
          :items="request.items"
          :max-height="request.art ? '240px' : '320px'"
          class="confirm-dialog-list"
        />
        <p v-if="!request.art" :id="messageId" class="confirm-dialog-message">{{ request.message }}</p>
        <Block v-if="request.typed" tag="form" @submit.prevent="confirm">
          <TextField
            v-model="typedText"
            autofocus
            required
            hide-details
            :label="`Type ${request.typed} to confirm`"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            @commit="confirm"
          />
        </Block>
        <ModalFooter>
          <Button v-autofocus="!request.typed" @click="cancel">{{ request.cancel }}</Button>
          <Button :color="request.actionColor" variant="solid" :disabled="!ready" @click="confirm">
            <component :is="request.icon" v-if="request.icon" size="small" />
            {{ request.action }}
          </Button>
        </ModalFooter>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
.confirm-dialog-message {
  margin: 0 0 14px;
  font-size: var(--fs-ui);
  color: var(--text-dim);
}
.confirm-dialog-list + .confirm-dialog-message {
  margin: 14px 0 0;
}

/* With an illustration the dialog opens on it, over a centered question, and may hold a panel about its subject. */
.confirm-dialog-hero {
  flex: 1;
  margin: 4px 0 4px;
  text-align: center;
}
.confirm-dialog-art-image {
  display: inline-flex;
  width: 88px;
  height: 88px;
  margin: 0;
  --illustration-tint: var(--accent);
}
.confirm-dialog-title {
  margin: 0;
  font-size: var(--fs-title-sm);
}
.confirm-dialog-hero p {
  margin: 0;
  font-size: var(--fs-ui);
  color: var(--text-dim);
}
.confirm-dialog-subject {
  padding: 14px;
}
.confirm-dialog-subject h3 {
  margin: 0;
  font-size: var(--fs-ui);
}
.confirm-dialog-badges {
  margin-top: 4px;
}
.confirm-dialog-goal {
  margin: 10px 0 0;
  font-size: var(--fs-md);
  color: var(--text);
}
.confirm-dialog-facts {
  margin: 12px 0 0;
  padding-top: 12px;
  border-top: 1px solid var(--border);
}
.confirm-dialog-facts dt {
  font-family: var(--font-sans);
  font-size: var(--fs-xs);
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--text-dim);
}
.confirm-dialog-facts dd {
  margin: 2px 0 0;
  font-size: var(--fs-md);
  color: var(--text);
  font-variant-numeric: tabular-nums;
}
.confirm-dialog-facts small {
  display: block;
  font-size: var(--fs-xs);
  color: var(--text-dim);
}
.confirm-dialog-subject-items {
  margin-top: 12px;
}
.confirm-dialog-subject .confirm-dialog-none {
  margin: 12px 0 0;
  font-size: var(--fs-md);
  color: var(--text-dim);
}
</style>
