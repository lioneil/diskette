import { effectScope, nextTick, ref, watch } from 'vue';
import { PREFERENCES } from '@/preferences.js';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

// Beside the board the sidebar is a column that can be hidden; on a phone it is a bottom sheet over a scrim.
const PHONE = '(max-width: 760px)';
let scope = null;
let isPhone = null;

// The desktop choice is kept in this browser; a phone starts with the sheet closed and never saves.
const saved = () => {
  try {
    return localStorage.getItem(PREFERENCES.sidebar) !== 'hidden';
  } catch {
    return true;
  }
};

const shown = ref(window.matchMedia(PHONE).matches ? false : saved());

// The watchers are shared by every caller, so they run once, in a scope no component owns.
const wire = (code) => {
  scope = effectScope(true);
  scope.run(() => {
    isPhone = useMediaQuery(PHONE);
    const { isAnyOpen } = useOverlay();
    watch(isPhone, (phone) => {
      shown.value = phone ? false : saved();
    });
    watch(shown, (open) => {
      if (isPhone.value) return;
      try {
        localStorage.setItem(PREFERENCES.sidebar, open ? 'shown' : 'hidden');
      } catch {
        // storage may be blocked; the choice lasts until the page closes
      }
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
          /** @type {HTMLElement | null} */ (document.querySelector('.dk-side a, .dk-side button'))?.focus();
          return;
        }
        const at = document.activeElement;
        if (at && at !== document.body && !at.closest('.dk-side')) return;
        /** @type {HTMLElement | null} */ (
          document.querySelector('.dk-bar button[aria-label="Toggle sidebar"]')
        )?.focus();
      });
    });
    watch(code, (c) => {
      if (c && isPhone.value) shown.value = false;
    });
  });
};

/**
 * Provides the sidebar's state. Beside the board the sidebar is a column that can be hidden; on a phone it is a bottom
 * sheet over a scrim.
 *
 * @returns {{
 *   shown: import('vue').Ref<boolean>,
 *   isPhone: import('vue').Ref<boolean>,
 *   toggle: () => void,
 *   closeSheet: () => void,
 *   closeOnEscape: () => boolean,
 * }} Whether the sidebar is shown, whether the window is phone width, the function that shows or hides it (nothing on a
 *   phone while a ticket is open, because the board and sidebar are both inert), the function that closes the sheet on
 *   a phone, and the function that closes the phone's sheet on Escape and returns whether it did; the ticket panel and
 *   the dialogs handle their own.
 */
export const useSidebar = () => {
  const { code, isOpen } = useTicketRoute();
  if (!scope) wire(code);

  const toggle = () => {
    // On a phone with a ticket open the board and sidebar are both inert, so a sheet would be unreachable.
    if (isPhone.value && isOpen.value) return;
    shown.value = !shown.value;
  };

  const closeSheet = () => {
    if (isPhone.value) shown.value = false;
  };

  // Escape closes the phone's sheet; the ticket panel and the dialogs handle their own.
  const closeOnEscape = () => {
    if (!isPhone.value || !shown.value) return false;
    shown.value = false;
    return true;
  };

  return { shown, isPhone, toggle, closeSheet, closeOnEscape };
};
