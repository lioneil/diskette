<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Kbd from '@/components/controls/Kbd.vue';
import Modal from '@/components/controls/Modal.vue';
import SectionLabel from '@/components/controls/SectionLabel.vue';
import { useMeta } from '@/composables/useMeta.js';
import { useShortcutTable } from '@/composables/useShortcutTable.js';
import { useShortcutsModal } from '@/composables/useShortcutsModal.js';

// The Keyboard shortcuts list: one titled section per group of the shared shortcut table, the same rows the key
// handlers read. Rows that change tickets are left out for a viewer without write access.
const { isOpen, close } = useShortcutsModal();
const { canWrite } = useMeta();
const { visibleGroups } = useShortcutTable();
</script>

<template>
  <Teleport to="body">
    <FadeTransition>
      <Modal v-if="isOpen" title="Keyboard shortcuts" backdrop-class="dk-shortcuts" autofocus-close @close="close">
        <div class="dialog-body">
          <section
            v-for="g in visibleGroups(canWrite)"
            :key="g.scope"
            class="dk-keys-group"
            :aria-labelledby="`keys-${g.scope}`"
          >
            <SectionLabel :id="`keys-${g.scope}`" tag="h3">{{ g.title }}</SectionLabel>
            <dl class="dk-keys">
              <template v-for="r in g.rows" :key="r.label">
                <dt>{{ r.label }}</dt>
                <dd>
                  <template v-for="(k, i) in r.keys" :key="i">
                    <Kbd v-if="k === 'Mod'" mod />
                    <span v-else-if="k === 'to' || k === 'then'" class="dk-keys-to">{{ k }}</span>
                    <Kbd v-else>{{ k }}</Kbd>
                  </template>
                </dd>
              </template>
            </dl>
          </section>
        </div>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
.dk-keys-group + .dk-keys-group {
  margin-top: 22px;
}
.dk-keys-group :deep(.section-label) {
  margin: 0 0 12px;
}
.dk-keys {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 10px 20px;
  margin: 0;
  font-size: var(--fs-md);
  color: var(--text);
}
.dk-keys dd {
  margin: 0;
  display: inline-flex;
  gap: 4px;
  justify-content: flex-end;
}
/* The word between the first and the last key of a range, such as 1 to 9 */
.dk-keys-to {
  align-self: center;
  padding: 0 2px;
  font-size: var(--fs-sm);
  color: var(--text-dim);
}

@media (max-width: 760px) {
  .dk-shortcuts :deep(.dialog) {
    max-height: 90dvh;
  }
  .backdrop.dk-shortcuts:not(.dk-leaving) :deep(.dialog) {
    animation: dk-sheet-in var(--dur) var(--ease-out);
  }
  .backdrop.dk-shortcuts.dk-leaving :deep(.dialog) {
    animation: dk-sheet-out 140ms var(--ease) forwards;
  }
}
</style>
