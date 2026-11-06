<script setup>
import { computed } from 'vue';
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Modal from '@/components/containers/Modal.vue';
import Flex from '@/components/containers/Flex.vue';
import ModalBody from '@/components/containers/ModalBody.vue';
import Button from '@/components/controls/Button.vue';
import RadioGroup from '@/components/controls/RadioGroup.vue';
import RadioOption from '@/components/controls/RadioOption.vue';
import SectionLabel from '@/components/display/SectionLabel.vue';
import IconMonitor from '@/components/icons/IconMonitor.vue';
import IconMoon from '@/components/icons/IconMoon.vue';
import IconSun from '@/components/icons/IconSun.vue';
import { useDoneWindow } from '@/composables/useDoneWindow.js';
import { useMeta } from '@/composables/useMeta.js';
import { useSettingsModal } from '@/composables/useSettingsModal.js';
import { useTheme } from '@/composables/useTheme.js';

const { meta } = useMeta();
const { theme, setTheme } = useTheme();
const { isOpen, close, address } = useSettingsModal();
const { setting } = useDoneWindow();

/** @type {{ key: 'system' | 'light' | 'dark', label: string, icon: import('vue').Component }[]} */
const themes = [
  { key: 'system', label: 'System', icon: IconMonitor },
  { key: 'light', label: 'Light', icon: IconSun },
  { key: 'dark', label: 'Dark', icon: IconMoon },
];
const me = computed(() => meta.value?.me);
</script>

<template>
  <Teleport to="body">
    <FadeTransition>
      <Modal
        v-if="isOpen"
        title="Settings"
        :max-width="640"
        max-height="min(860px, calc(100dvh - 40px))"
        @close="close"
      >
        <ModalBody>
          <Flex direction="column">
            <Flex tag="section" direction="column" gap="small" class="dk-set">
              <SectionLabel tag="h3">Appearance</SectionLabel>
              <p class="dk-set-desc">
                The board's color theme. Applied immediately and remembered in this browser; System follows your
                computer's light or dark setting.
              </p>
              <div class="dk-set-card">
                <div class="dk-set-row dk-set-stack">
                  <span id="theme-lbl" class="dk-set-title">Theme</span>
                  <div class="btn-group dk-theme" role="group" aria-labelledby="theme-lbl">
                    <Button
                      v-for="t in themes"
                      :key="t.key"
                      v-autofocus="theme === t.key"
                      variant="depressed"
                      :aria-pressed="theme === t.key"
                      @click="setTheme(t.key)"
                    >
                      <component :is="t.icon" class="settings-modal-theme-icon" /> {{ t.label }}
                    </Button>
                  </div>
                </div>
              </div>
            </Flex>
            <Flex tag="section" direction="column" gap="small" class="dk-set">
              <SectionLabel tag="h3">Board</SectionLabel>
              <p class="dk-set-desc">
                Which tickets the Done column shows. Remembered in this browser. The button at the foot of the column
                shows the rest.
              </p>
              <div class="dk-set-card">
                <div class="dk-set-row dk-set-stack">
                  <RadioGroup v-model="setting" label="Done column">
                    <RadioOption value="sprint" hint="Falls back to the last 14 days when no sprint is active.">
                      Active sprint
                    </RadioOption>
                    <RadioOption value="days">Last 14 days</RadioOption>
                  </RadioGroup>
                </div>
              </div>
            </Flex>
            <Flex v-if="meta" tag="section" direction="column" gap="small" class="dk-set">
              <SectionLabel tag="h3">This board</SectionLabel>
              <p class="dk-set-desc">Where the board reads from. Set when <code>diskette serve</code> starts.</p>
              <div class="dk-set-card">
                <div class="dk-set-row dk-set-stack">
                  <dl class="meta-grid">
                    <dt>Project</dt>
                    <dd>{{ meta.name }}, key {{ meta.key }}</dd>
                    <dt>Folder</dt>
                    <dd>
                      <code>{{ meta.dir }}</code>
                    </dd>
                    <dt>Served at</dt>
                    <dd>
                      <code>{{ address }}</code>
                    </dd>
                    <dt>You are</dt>
                    <dd v-if="me">{{ me.handle }}, set with <code>diskette whoami</code></dd>
                    <dd v-else>nobody yet, set it with <code>diskette whoami</code></dd>
                  </dl>
                </div>
              </div>
            </Flex>
          </Flex>
        </ModalBody>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
/* ---------- Settings ---------- */
.settings-modal-theme-icon {
  font-size: 16px;
}
.dk-set {
  color: var(--text);
}
.dk-set-desc {
  margin: 0;
  font-size: var(--fs-md);
  color: var(--text-dim);
  line-height: 1.5;
}
.dk-set-desc code,
.dk-set-card code {
  font-family: var(--font-mono);
  font-size: 0.92em;
  overflow-wrap: anywhere;
}
.dk-set-card {
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
}
.dk-set-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  padding: 16px 18px;
}
.dk-set-row + .dk-set-row {
  border-top: 1px solid var(--border);
}
.dk-set-row.dk-set-stack {
  flex-direction: column;
  align-items: stretch;
  gap: 10px;
}
.dk-set-title {
  display: block;
  font-size: var(--fs-ui);
  font-weight: 600;
  color: var(--text);
}
.dk-theme {
  display: flex;
  gap: 6px;
}
.dk-theme .btn {
  flex: 1;
  border-color: transparent;
}
.dk-theme .btn[aria-pressed='true'] {
  border-color: var(--border-strong);
}
.dk-set .meta-grid {
  font-size: var(--fs-md);
}

@media (max-width: 760px) {
  .dk-set-row {
    padding: 14px;
  }
  .dk-theme .btn {
    min-height: 40px;
  }
}
</style>
