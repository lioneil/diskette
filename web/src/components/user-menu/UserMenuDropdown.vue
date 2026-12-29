<script setup>
import DropMenu from '@/components/containers/DropMenu.vue';
import Button from '@/components/controls/Button.vue';
import StatusDot from '@/components/feedback/StatusDot.vue';
import Avatar from '@/components/images/Avatar.vue';
import UserMenuIdentity from '@/components/user-menu/UserMenuIdentity.vue';
import { useUserMenuDropdown } from '@/composables/useUserMenuDropdown.js';

/**
 * The app bar's user menu: an avatar button that opens the viewer's identity, Keyboard shortcuts, Settings, About and a
 * link to the project's GitHub page. While a newer release's news is unread, the button carries a dot.
 */
const { handle, buttonLabel, menuLabel, isUnread, items, pick } = useUserMenuDropdown();
</script>

<template>
  <DropMenu :aria-label="menuLabel" :items="items" :keep-open="false" role="menuitem" @pick="pick">
    <template #trigger="{ open, toggle, keys }">
      <Button
        :aria-expanded="open"
        :aria-label="buttonLabel"
        aria-haspopup="menu"
        icon
        rounded="pill"
        size="x-small"
        title="User menu"
        @click="toggle"
        @keydown="keys"
      >
        <Avatar :handle="handle" :ring="false" title="User menu" />
        <StatusDot v-if="isUnread" bg-color="var(--accent)" class="user-menu-dropdown-dot" />
      </Button>
    </template>
    <template #prepend-item="{ phone }">
      <UserMenuIdentity :phone="phone" />
    </template>
  </DropMenu>
</template>

<style scoped>
/* The ring in the app bar's color separates the dot from the avatar under it. */
.user-menu-dropdown-dot {
  position: absolute;
  top: 1px;
  right: 0;
  box-shadow: 0 0 0 2px var(--surface);
  pointer-events: none;
}
</style>
