import { computed, effectScope, nextTick, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useOverlay } from '@/composables/useOverlay.js';

// Beside the board the sidebar is a column that can be hidden; on a phone it is a bottom sheet over a scrim.
const PHONE = '(max-width: 760px)';
let scope = null;
let isPhone = null;
const shown = ref(!window.matchMedia(PHONE).matches);

// The watchers are shared by every caller, so they run once, in a scope no component owns.
function wire(route) {
  scope = effectScope(true);
  scope.run(() => {
    isPhone = useMediaQuery(PHONE);
    const { isAnyOpen } = useOverlay();
    watch(isPhone, (phone) => {
      shown.value = !phone;
    });
    watch(isAnyOpen, (open) => {
      if (open && isPhone.value) shown.value = false;
    });
    // The open sheet takes focus and the board behind it is inert; closing hands focus back to the toggle,
    // unless something else (a dialog, the ticket panel) has already taken it.
    watch(shown, (open) => {
      if (!isPhone.value) return;
      nextTick(() => {
        if (open) {
          document.querySelector('.dk-side a, .dk-side button')?.focus();
          return;
        }
        const at = document.activeElement;
        if (at && at !== document.body && !at.closest('.dk-side')) return;
        document.querySelector('.dk-bar button[aria-label="Toggle sidebar"]')?.focus();
      });
    });
    watch(
      () => route.params.code,
      (code) => {
        if (code && isPhone.value) shown.value = false;
      },
    );
  });
}

export function useSidebar() {
  const route = useRoute();
  if (!scope) wire(route);
  const ticketOpen = computed(() => !!route.params.code);

  function toggle() {
    // On a phone with a ticket open the board and sidebar are both inert, so a sheet would be unreachable.
    if (isPhone.value && ticketOpen.value) return;
    shown.value = !shown.value;
  }

  function closeSheet() {
    if (isPhone.value) shown.value = false;
  }

  // Escape closes the phone's sheet; the ticket panel and the dialogs handle their own.
  function closeOnEscape() {
    if (!isPhone.value || !shown.value) return false;
    shown.value = false;
    return true;
  }

  return { shown, isPhone, toggle, closeSheet, closeOnEscape };
}
