<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import IconColumns3 from '@/components/icons/IconColumns3.vue'
import IconKeyboard from '@/components/icons/IconKeyboard.vue'
import IconLink from '@/components/icons/IconLink.vue'
import IconMonitor from '@/components/icons/IconMonitor.vue'
import IconMoon from '@/components/icons/IconMoon.vue'
import IconPanelLeft from '@/components/icons/IconPanelLeft.vue'
import IconSettings from '@/components/icons/IconSettings.vue'
import IconSun from '@/components/icons/IconSun.vue'
import AppBar from './components/shell/AppBar.vue'
import OfflineBanner from './components/shell/OfflineBanner.vue'
import SettingsModal from './components/shell/SettingsModal.vue'
import Sidebar from './components/sidebar/Sidebar.vue'
import CommandPalette from './components/controls/CommandPalette.vue'
import ShortcutsModal from './components/controls/ShortcutsModal.vue'
import Toaster from './components/controls/Toaster.vue'
import { useCopy } from './composables/useCopy.js'
import { useLiveUpdates } from './composables/useLiveUpdates.js'
import { useMeta } from './composables/useMeta.js'
import { useRecent } from './composables/useRecent.js'
import { useShortcuts } from './composables/useShortcuts.js'
import { useTheme } from './composables/useTheme.js'
import { useToast } from './composables/useToast.js'

const route = useRoute()
const router = useRouter()
const { meta, loadMeta } = useMeta()
const { start, retry, connected } = useLiveUpdates()
const { remember } = useRecent()
const { setTheme } = useTheme()
const { copyTicketLink } = useCopy()
const { toast } = useToast()

// The route names the open ticket.
const code = computed(() => route.params.code || '')

// ---------- Sidebar ----------
// Beside the board it is a column that can be hidden; on a phone it is a bottom sheet over a scrim.
const phone = window.matchMedia('(max-width: 760px)')
const mobile = ref(phone.matches)
const sideShown = ref(!phone.matches)

function onPhone(e) {
  mobile.value = e.matches
  sideShown.value = !e.matches
}

const toggleSide = () => {
  // On a phone with a ticket open the board and sidebar are both inert, so a sheet would be unreachable.
  if (mobile.value && code.value) return
  sideShown.value = !sideShown.value
}
const closeSheet = () => {
  if (mobile.value) sideShown.value = false
}

// The open sheet takes focus and the board behind it is inert; closing hands focus back to the toggle,
// unless something else (a dialog, the ticket panel) has already taken it.
watch(sideShown, (open) => {
  if (!mobile.value) return
  nextTick(() => {
    if (open) {
      document.querySelector('.dk-side a, .dk-side button')?.focus()
      return
    }
    const at = document.activeElement
    if (at && at !== document.body && !at.closest('.dk-side')) return
    document.querySelector('.dk-bar button[aria-label="Toggle sidebar"]')?.focus()
  })
})

// ---------- Dialogs ----------
// One at a time: the palette, settings or the shortcuts list. The page behind is inert while open.
const overlay = ref(null)
const paletteQuery = ref('')
let opener = null

function show(name, prefill = '') {
  if (!overlay.value) opener = document.activeElement
  closeSheet()
  if (name === 'palette') paletteQuery.value = prefill
  overlay.value = name
}

// restore puts focus back where it was before the dialog opened.
function hide(restore = true) {
  overlay.value = null
  if (!restore) return
  nextTick(() => {
    if (opener?.isConnected && opener !== document.body) opener.focus()
  })
}

function openPalette(prefill) {
  if (overlay.value === 'palette') {
    if (prefill) paletteQuery.value = prefill
    else hide()
  } else if (!overlay.value) show('palette', prefill)
}

function openTicket(c) {
  hide(false)
  router.push(`/board/${encodeURIComponent(c)}`)
}

// A command that changes the page closes the palette and gives focus back to where it was.
function then(fn) {
  return () => {
    hide()
    fn()
  }
}

function pickTheme(name, said) {
  return then(() => {
    setTheme(name)
    toast(said, 'info')
  })
}

const commands = computed(() => {
  const list = [
    {
      label: 'Go to the board',
      icon: IconColumns3,
      run: () => {
        hide(false)
        router.push('/board')
      },
    },
    { label: 'Open settings', icon: IconSettings, kbd: ['mod', ','], run: () => show('settings') },
    { label: 'Theme: follow the system', icon: IconMonitor, run: pickTheme('system', 'Theme follows the system') },
    { label: 'Theme: light', icon: IconSun, run: pickTheme('light', 'Light theme') },
    { label: 'Theme: dark', icon: IconMoon, run: pickTheme('dark', 'Dark theme') },
    { label: 'Show keyboard shortcuts', icon: IconKeyboard, kbd: ['?'], run: () => show('shortcuts') },
    { label: 'Toggle the sidebar', icon: IconPanelLeft, kbd: ['['], run: then(toggleSide) },
  ]
  if (code.value) {
    list.push({
      label: 'Copy a link to this ticket',
      icon: IconLink,
      run: then(() => copyTicketLink(code.value)),
    })
  }
  return list
})

useShortcuts({
  palette: openPalette,
  // The same key closes settings again; over another dialog it does nothing.
  settings: () => {
    if (overlay.value === 'settings') hide()
    else if (!overlay.value) show('settings')
  },
  shortcuts: () => show('shortcuts'),
  side: toggleSide,
  overlay: () => !!overlay.value,
  // Escape closes the phone's sidebar sheet; the ticket panel and the dialogs handle their own.
  escape: () => {
    if (!mobile.value || !sideShown.value) return false
    sideShown.value = false
    return true
  },
})

// ---------- Page ----------
watch(code, (c) => {
  if (!c) return
  remember(c)
  closeSheet()
}, { immediate: true })

watch(
  meta,
  (m) => {
    if (m) document.title = `${m.name} board`
  },
  { immediate: true },
)

onMounted(() => {
  phone.addEventListener('change', onPhone)
  loadMeta().catch(() => {})
  start(() => code.value)
})
onBeforeUnmount(() => phone.removeEventListener('change', onPhone))
</script>

<template>
  <div class="dk-app" :inert="!!overlay">
    <AppBar
      :side-shown="sideShown"
      @toggle-side="toggleSide"
      @palette="show('palette')"
      @shortcuts="show('shortcuts')"
      @settings="show('settings')"
    />
    <Transition enter-active-class="dk-entering" leave-active-class="dk-leaving">
      <OfflineBanner v-if="!connected" @retry="retry" />
    </Transition>
    <div class="dk-body">
      <Transition enter-active-class="dk-entering" leave-active-class="dk-leaving">
        <Sidebar v-if="sideShown" :inert="!!code" @settings="show('settings')" @navigate="closeSheet" />
      </Transition>
      <main id="main" class="dk-main" :inert="!!code || (mobile && sideShown)">
        <router-view />
      </main>
      <Transition enter-active-class="dk-entering" leave-active-class="dk-leaving">
        <div v-if="mobile && sideShown" class="dk-scrim" aria-hidden="true" @click="sideShown = false"></div>
      </Transition>
      <div id="dk-overlays"></div>
    </div>
  </div>
  <Teleport to="body">
    <Transition enter-active-class="dk-entering" leave-active-class="dk-leaving">
      <CommandPalette
        v-if="overlay === 'palette'"
        v-model:query="paletteQuery"
        :commands="commands"
        @open="openTicket"
        @close="hide()"
      />
    </Transition>
    <Transition enter-active-class="dk-entering" leave-active-class="dk-leaving">
      <SettingsModal v-if="overlay === 'settings'" @close="hide()" />
    </Transition>
    <Transition enter-active-class="dk-entering" leave-active-class="dk-leaving">
      <ShortcutsModal v-if="overlay === 'shortcuts'" @close="hide()" />
    </Transition>
  </Teleport>
  <Toaster />
</template>
