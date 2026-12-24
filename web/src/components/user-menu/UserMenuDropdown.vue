<script setup>
import DropMenu from '@/components/containers/DropMenu.vue';
import Button from '@/components/controls/Button.vue';
import Avatar from '@/components/images/Avatar.vue';
import UserMenuIdentity from '@/components/user-menu/UserMenuIdentity.vue';
import { useUserMenuDropdown } from '@/composables/useUserMenuDropdown.js';

/**
 * The app bar's user menu: an avatar button that opens the viewer's identity, Keyboard shortcuts, Settings, About and a
 * link to the project's GitHub page.
 */
const { handle, buttonLabel, menuLabel, items, pick } = useUserMenuDropdown();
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
      </Button>
    </template>
    <template #prepend-item="{ phone }">
      <UserMenuIdentity :phone="phone" />
    </template>
  </DropMenu>
</template>
