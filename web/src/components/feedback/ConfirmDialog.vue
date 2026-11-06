<script setup>
import { useId } from 'vue';
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Modal from '@/components/containers/Modal.vue';
import ModalFooter from '@/components/containers/ModalFooter.vue';
import ModalHeader from '@/components/containers/ModalHeader.vue';
import Button from '@/components/controls/Button.vue';
import TextField from '@/components/controls/TextField.vue';
import Badge from '@/components/feedback/Badge.vue';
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
          <div class="dk-confirm-hero">
            <component :is="request.art" class="confirm-dialog-art-image" />
            <h2 class="confirm-dialog-title">{{ request.title }}</h2>
            <p :id="messageId">{{ request.message }}</p>
          </div>
        </ModalHeader>
        <section v-if="request.subject" class="dk-confirm-subject" :aria-label="request.subject.name">
          <h3>{{ request.subject.name }}</h3>
          <div class="dk-confirm-badges">
            <Badge v-for="badge in request.subject.badges" :key="badge">{{ badge }}</Badge>
          </div>
          <p v-if="request.subject.text" class="dk-confirm-goal">{{ request.subject.text }}</p>
          <dl class="dk-confirm-facts">
            <div v-for="fact in request.subject.facts" :key="fact.label">
              <dt>{{ fact.label }}</dt>
              <dd>
                {{ fact.value }}<small v-if="fact.note">{{ fact.note }}</small>
              </dd>
            </div>
          </dl>
          <ul v-if="request.items.length" class="dk-confirm-items" :aria-label="request.subject.listLabel">
            <li v-for="item in request.items" :key="item.code">
              <span class="dk-confirm-code">{{ item.code }}</span>
              <span class="dk-confirm-title">{{ item.title }}</span>
              <span class="dk-confirm-points">{{ item.points ? `${item.points} pts` : '' }}</span>
            </li>
          </ul>
          <p v-else class="dk-confirm-none">{{ request.subject.empty }}</p>
        </section>
        <ul v-else-if="request.items.length" class="dk-confirm-items">
          <li v-for="item in request.items" :key="item.code">
            <span class="dk-confirm-code">{{ item.code }}</span>
            <span class="dk-confirm-title">{{ item.title }}</span>
            <span class="dk-confirm-points">{{ item.points ? `${item.points} pts` : '' }}</span>
          </li>
        </ul>
        <p v-if="!request.art" :id="messageId" class="dk-confirm-text">{{ request.message }}</p>
        <form v-if="request.typed" @submit.prevent="confirm">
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
        </form>
        <ModalFooter>
          <Button v-autofocus="!request.typed" @click="cancel">{{ request.cancel }}</Button>
          <Button variant="primary" :disabled="!ready" @click="confirm">
            <component :is="request.icon" v-if="request.icon" class="confirm-dialog-action-icon" />
            {{ request.action }}
          </Button>
        </ModalFooter>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
.dk-confirm-text {
  margin: 0 0 14px;
  font-size: var(--fs-ui);
  color: var(--text-dim);
}
.dk-confirm-items {
  list-style: none;
  margin: 0;
  padding: 4px;
  max-height: 320px;
  overflow-y: auto;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--surface-2);
}
.dk-confirm-items li {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 10px;
  align-items: baseline;
  padding: 6px 8px;
  font-size: var(--fs-md);
  color: var(--text);
}
.dk-confirm-code,
.dk-confirm-points {
  font-size: var(--fs-xs);
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}
.dk-confirm-points {
  font-weight: 600;
}
.dk-confirm-title {
  overflow-wrap: anywhere;
}
.dk-confirm-items + .dk-confirm-text {
  margin: 14px 0 0;
}

/* With an illustration the dialog opens on it, over a centered question, and may hold a panel about its subject. */
.dk-confirm-hero {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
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
.confirm-dialog-action-icon {
  font-size: 14px;
}
.confirm-dialog-title {
  margin: 0;
  font-size: var(--fs-title-sm);
}
.dk-confirm-hero p {
  margin: 0;
  font-size: var(--fs-ui);
  color: var(--text-dim);
}
.confirm-dialog-art .dk-confirm-items {
  max-height: 240px;
}
.dk-confirm-subject {
  padding: 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--surface-2);
}
.dk-confirm-subject h3 {
  margin: 0;
  font-size: var(--fs-ui);
}
.dk-confirm-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 4px;
}
.dk-confirm-goal {
  margin: 10px 0 0;
  font-size: var(--fs-md);
  color: var(--text);
}
.dk-confirm-facts {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin: 12px 0 0;
  padding-top: 12px;
  border-top: 1px solid var(--border);
}
.dk-confirm-facts dt {
  font-family: var(--font-sans);
  font-size: var(--fs-xs);
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--text-dim);
}
.dk-confirm-facts dd {
  margin: 2px 0 0;
  font-size: var(--fs-md);
  color: var(--text);
  font-variant-numeric: tabular-nums;
}
.dk-confirm-facts small {
  display: block;
  font-size: var(--fs-xs);
  color: var(--text-dim);
}
.dk-confirm-subject .dk-confirm-items {
  margin-top: 12px;
  max-height: 168px;
}
.dk-confirm-none {
  margin: 12px 0 0;
  font-size: var(--fs-md);
  color: var(--text-dim);
}
@media (max-width: 760px) {
  .dk-confirm-facts {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
