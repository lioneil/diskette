<script setup>
import { computed, onMounted, ref } from 'vue'
import IconMonitor from '@/components/icons/IconMonitor.vue'
import IconMoon from '@/components/icons/IconMoon.vue'
import IconSun from '@/components/icons/IconSun.vue'
import IconX from '@/components/icons/IconX.vue'
import { useEscapeClose } from '../../composables/useEscapeClose.js'
import { useMeta } from '../../composables/useMeta.js'
import { useTheme } from '../../composables/useTheme.js'
import { useFocusTrap } from '../../composables/useFocusTrap.js'

const emit = defineEmits(['close'])
const { meta } = useMeta()
const { theme, setTheme } = useTheme()

const dialog = ref(null)
const themes = [
  { key: 'system', label: 'System', icon: IconMonitor },
  { key: 'light', label: 'Light', icon: IconSun },
  { key: 'dark', label: 'Dark', icon: IconMoon },
]
const address = window.location.origin
const me = computed(() => meta.value?.me)

useEscapeClose(() => emit('close'))
useFocusTrap(dialog, () => true)
onMounted(() => dialog.value?.querySelector('[aria-pressed="true"]')?.focus())
</script>

<template>
  <div class="backdrop dk-settings" @mousedown.self="emit('close')">
    <div ref="dialog" class="dialog flush" role="dialog" aria-modal="true" aria-labelledby="settings-title">
      <div class="dialog-head">
        <h2 id="settings-title" class="dialog-title">Settings</h2>
        <button class="btn ghost icon-only sm" type="button" aria-label="Close" @click="emit('close')">
          <IconX />
        </button>
      </div>
      <div class="dialog-body">
        <section class="dk-set">
          <h3 class="section-label">Appearance</h3>
          <p class="dk-set-desc">The board's colour theme. Applied immediately and remembered in this browser; System follows your computer's light or dark setting.</p>
          <div class="dk-set-card">
            <div class="dk-set-row dk-set-stack">
              <span id="theme-lbl" class="dk-set-title">Theme</span>
              <div class="btn-group dk-theme" role="group" aria-labelledby="theme-lbl">
                <button
                  v-for="t in themes"
                  :key="t.key"
                  class="btn depressed sm"
                  type="button"
                  :aria-pressed="theme === t.key"
                  @click="setTheme(t.key)"
                >
                  <component :is="t.icon" class="s16" /> {{ t.label }}
                </button>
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
    </div>
  </div>
</template>
