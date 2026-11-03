<script setup>
import { computed } from 'vue';
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Button from '@/components/controls/Button.vue';
import Modal from '@/components/controls/Modal.vue';
import RadioOption from '@/components/controls/RadioOption.vue';
import SectionLabel from '@/components/controls/SectionLabel.vue';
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
      <Modal v-if="isOpen" title="Settings" backdrop-class="dk-settings" dialog-class="flush" @close="close">
        <div class="dialog-body">
          <section class="dk-set">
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
                    <component :is="t.icon" class="s16" /> {{ t.label }}
                  </Button>
                </div>
              </div>
            </div>
          </section>
          <section class="dk-set">
            <SectionLabel tag="h3">Board</SectionLabel>
            <p class="dk-set-desc">
              Which tickets the Done column shows. Remembered in this browser. The button at the foot of the column
              shows the rest.
            </p>
            <div class="dk-set-card">
              <div class="dk-set-row dk-set-stack">
                <fieldset class="radio-group dk-window-choice">
                  <legend class="dk-set-title">Done column</legend>
                  <div>
                    <RadioOption
                      v-model="setting"
                      name="done-window"
                      value="sprint"
                      aria-describedby="done-window-sprint-hint"
                    >
                      Active sprint
                    </RadioOption>
                    <p id="done-window-sprint-hint" class="field-hint radio-hint">
                      Falls back to the last 14 days when no sprint is active.
                    </p>
                  </div>
                  <RadioOption v-model="setting" name="done-window" value="days">Last 14 days</RadioOption>
                </fieldset>
              </div>
            </div>
          </section>
          <section v-if="meta" class="dk-set">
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
          </section>
        </div>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
/* ---------- Settings ---------- */
.dk-settings :deep(.dialog) {
  max-width: 640px;
  max-height: min(860px, calc(100dvh - 40px));
}
.dk-settings .dialog-body {
  padding: 4px 22px 24px;
  color: var(--text);
}
.dk-set {
  padding-top: 20px;
}
.dk-set-desc {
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
.dk-window-choice legend.dk-set-title {
  font-size: var(--fs-ui);
  font-weight: 600;
  margin-bottom: 10px;
}
/* Names .dialog-body as well, so it outranks the shared .dialog-body p margin. */
.dk-settings .dialog-body .radio-hint {
  margin: 2px 0 0 24px;
}
.dk-settings .meta-grid {
  font-size: var(--fs-md);
}

@media (max-width: 760px) {
  .dk-settings :deep(.dialog) {
    max-height: 90dvh;
  }
  .backdrop.dk-settings:not(.dk-leaving) :deep(.dialog) {
    animation: dk-sheet-in var(--dur) var(--ease-out);
  }
  .backdrop.dk-settings.dk-leaving :deep(.dialog) {
    animation: dk-sheet-out 140ms var(--ease) forwards;
  }
  .dk-settings .dialog-body {
    padding: 0 16px 20px;
  }
  .dk-set-row {
    padding: 14px;
  }
  .dk-theme .btn {
    min-height: 40px;
  }
}
</style>
