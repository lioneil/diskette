<script setup>
import { computed } from 'vue'
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Button from '@/components/controls/Button.vue'
import Modal from '@/components/controls/Modal.vue';
import IconMonitor from '@/components/icons/IconMonitor.vue'
import IconMoon from '@/components/icons/IconMoon.vue'
import IconSun from '@/components/icons/IconSun.vue'
import { useMeta } from '@/composables/useMeta.js'
import { useSettingsModal } from '@/composables/useSettingsModal.js';
import { useTheme } from '@/composables/useTheme.js'

const { meta } = useMeta()
const { theme, setTheme } = useTheme()
const { isOpen, close, address } = useSettingsModal();

const themes = [
  { key: 'system', label: 'System', icon: IconMonitor },
  { key: 'light', label: 'Light', icon: IconSun },
  { key: 'dark', label: 'Dark', icon: IconMoon },
]
const me = computed(() => meta.value?.me)
</script>

<template>
  <Teleport to="body">
    <FadeTransition>
      <Modal v-if="isOpen" title="Settings" backdrop-class="dk-settings" dialog-class="flush" @close="close">
      <div class="dialog-body">
        <section class="dk-set">
          <h3 class="section-label">Appearance</h3>
          <p class="dk-set-desc">The board's colour theme. Applied immediately and remembered in this browser; System follows your computer's light or dark setting.</p>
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
        <section v-if="meta" class="dk-set">
          <h3 class="section-label">This board</h3>
          <p class="dk-set-desc">Where the board reads from. Set when <code>diskette serve</code> starts.</p>
          <div class="dk-set-card">
            <div class="dk-set-row dk-set-stack">
              <dl class="meta-grid">
                <dt>Project</dt><dd>{{ meta.name }}, key {{ meta.key }}</dd>
                <dt>Folder</dt><dd><code>{{ meta.dir }}</code></dd>
                <dt>Served at</dt><dd><code>{{ address }}</code></dd>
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
