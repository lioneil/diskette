<script setup>
import DropMenu from '@/components/containers/DropMenu.vue';
import Button from '@/components/controls/Button.vue';
import Avatar from '@/components/images/Avatar.vue';
import UserMenuIdentity from '@/components/user-menu/UserMenuIdentity.vue';
import { useUserMenu } from '@/composables/useUserMenu.js';

/**
 * The app bar's user menu: an avatar button that opens the viewer's identity, Keyboard shortcuts, Settings, About and a
 * link to the project's GitHub page.
 */
const { handle, name, buttonLabel, menuLabel, items, pick } = useUserMenu();
</script>

<template>
  <DropMenu :items="items" role="menuitem" :keep-open="false" :aria-label="menuLabel" @pick="pick">
    <template #trigger="{ open, toggle, keys }">
      <Button
        icon
        size="x-small"
        rounded="pill"
        :aria-label="buttonLabel"
        aria-haspopup="menu"
        :aria-expanded="open"
        title="User menu"
        @click="toggle"
        @keydown="keys"
      >
        <Avatar :handle="handle" :ring="false" title="User menu" />
      </Button>
    </template>
    <template #prepend-item="{ phone }">
      <UserMenuIdentity :handle="handle" :name="name" :phone="phone" />
    </template>
  </DropMenu>
</template>
