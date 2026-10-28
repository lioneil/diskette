import { onBeforeUnmount, onMounted } from 'vue'

const platform = typeof navigator === 'undefined' ? '' : navigator.userAgentData?.platform || navigator.platform || ''
export const isMac = /Mac|iPhone|iPad/.test(platform)

const typing = (el) => !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable)

// The app-wide keys. The handlers are { palette(prefill), settings(), shortcuts(), side(), escape() },
// and overlay() says whether a dialog or the palette is open, which keeps the plain keys quiet.
export function useShortcuts({ palette, settings, shortcuts, side, escape, overlay }) {
  function onKey(e) {
    const mod = e.ctrlKey || e.metaKey
    const k = e.key

    if (mod && !e.altKey && k.toLowerCase() === 'k') {
      e.preventDefault()
      palette('')
      return
    }
    if (mod && e.shiftKey && !e.altKey && k.toLowerCase() === 'p') {
      e.preventDefault()
      palette('>')
      return
    }
    // Ctrl+, is the settings key in browsers and editors alike.
    if (mod && !e.altKey && !e.shiftKey && k === ',') {
      e.preventDefault()
      settings()
      return
    }
    if (k === 'Escape') {
      if (!overlay() && escape()) e.preventDefault()
      return
    }
    if (overlay() || typing(e.target) || mod || e.altKey) return
    if (k === '?') {
      e.preventDefault()
      shortcuts()
    } else if (k === '[') {
      e.preventDefault()
      side()
    }
  }

  onMounted(() => document.addEventListener('keydown', onKey))
  onBeforeUnmount(() => document.removeEventListener('keydown', onKey))
}
