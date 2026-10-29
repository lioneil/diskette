<script setup>
import { useTemplateRef } from 'vue';
import IconCheck from '@/components/icons/IconCheck.vue';
import IconUser from '@/components/icons/IconUser.vue';
import Avatar from './Avatar.vue';
import FadeTransition from '@/components/animations/FadeTransition.vue';
import { useDropMenu } from '@/composables/useDropMenu.js';

// A menu that opens under its trigger. Items are { key, label, checked, handle? }; a handle leads
// the row with that person's avatar, which the tick replaces once the item is chosen.
const props = defineProps({
  items: { type: Array, required: true },
  role: { type: String, default: 'menuitemcheckbox' },
  // A checkbox menu stays open for more picks; a radio menu closes on the pick.
  keepOpen: { type: Boolean, default: true },
});
const emit = defineEmits(['pick']);

const panel = useTemplateRef('panel');
const { open, pos, toggle, pick, keydown } = useDropMenu(props, emit, panel);
</script>

<template>
  <slot name="trigger" :open="open" :toggle="toggle" />
  <Teleport to="body">
    <FadeTransition>
      <div
        v-if="open"
        ref="panel"
        class="menu-panel dk-menu"
        role="menu"
        :style="{ top: pos.top + 'px', left: pos.left + 'px', maxHeight: pos.maxHeight + 'px', overflowY: 'auto' }"
        @keydown="keydown"
      >
        <button
          v-for="(it, i) in items"
          :key="it.key"
          :class="['mi', { 'dk-lead': it.handle || it.nobody }]"
          type="button"
          :role="role"
          :aria-checked="it.checked"
          tabindex="-1"
          @click="pick(i)"
        >
          <span class="check">
            <IconCheck v-if="it.checked" />
            <Avatar v-else-if="it.handle" :handle="it.handle" />
            <span v-else-if="it.nobody" class="avatar more dk-nobody" title="Unassigned"><IconUser /></span>
          </span>
          <span class="lbl">{{ it.label }}</span>
        </button>
      </div>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
/* Avatars sit in flex rows that would otherwise left-align their initials */
.dk-menu .avatar {
  justify-content: center;
  align-items: center;
  line-height: 1;
  text-align: center;
}
.avatar.dk-nobody .i {
  width: 13px;
  height: 13px;
}
.dk-menu .mi .avatar {
  box-shadow: none;
}

/* A row with a leading avatar shows the tick in the avatar's place when it is chosen */
.dk-menu .mi.dk-lead .check {
  width: 24px;
  height: 24px;
  align-items: center;
  justify-content: center;
}
.dk-menu .mi.dk-lead {
  gap: 10px;
}
.dk-menu {
  transform-origin: top left;
}
.dk-menu.dk-entering {
  animation: dk-pop-in var(--dur-instant) var(--ease-out);
}
.dk-menu.dk-leaving {
  animation: dk-fade-out 90ms var(--ease) forwards;
}
</style>
