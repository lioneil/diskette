<script setup>
import { useTemplateRef } from 'vue';
import IconCalendar from '@/components/icons/IconCalendar.vue';
import IconCheck from '@/components/icons/IconCheck.vue';
import IconCornerDownRight from '@/components/icons/IconCornerDownRight.vue';
import IconExternalLink from '@/components/icons/IconExternalLink.vue';
import IconHash from '@/components/icons/IconHash.vue';
import IconTag from '@/components/icons/IconTag.vue';
import IconTimer from '@/components/icons/IconTimer.vue';
import Avatar from './Avatar.vue';
import FadeTransition from '@/components/animations/FadeTransition.vue';
import { useDropMenu } from '@/composables/useDropMenu.js';

// A menu that opens under its trigger. Items are { key, label, checked, handle?, icon?, role? }; a handle leads
// the row with that person's avatar and an icon, named by one of the keys of ICONS, with that icon, which the tick
// replaces once the item is chosen.
// role overrides the menu's role for one row. show(el, opener) opens the menu without its trigger and hide closes it.
const props = defineProps({
  items: { type: Array, required: true },
  role: { type: String, default: 'menuitemcheckbox' },
  // A checkbox menu stays open for more picks; a radio menu closes on the pick.
  keepOpen: { type: Boolean, default: true },
});
const emit = defineEmits(['pick']);

const ICONS = {
  hash: IconHash,
  timer: IconTimer,
  calendar: IconCalendar,
  'corner-down-right': IconCornerDownRight,
  tag: IconTag,
  'external-link': IconExternalLink,
};

const panel = useTemplateRef('panel');
const { open, pos, show, hide, toggle, pick, keydown } = useDropMenu(props, (key) => emit('pick', key), panel);
defineExpose({ show, hide });
</script>

<template>
  <slot name="trigger" :open="open" :toggle="toggle" />
  <Teleport to="body">
    <FadeTransition>
      <div
        v-if="open"
        ref="panel"
        :class="['menu-panel', 'dk-menu', { 'dk-actions': role === 'menuitem' }]"
        role="menu"
        :style="{ top: pos.top + 'px', left: pos.left + 'px', maxHeight: pos.maxHeight + 'px', overflowY: 'auto' }"
        @keydown="keydown"
      >
        <button
          v-for="(it, i) in items"
          :key="it.key"
          :class="['mi', { 'dk-lead': it.handle || it.nobody }]"
          type="button"
          :role="it.role || role"
          :aria-checked="(it.role || role) === 'menuitem' ? undefined : it.checked"
          tabindex="-1"
          @click="pick(i)"
        >
          <span class="check">
            <IconCheck v-if="it.checked" />
            <Avatar v-else-if="it.handle" :handle="it.handle" />
            <Avatar v-else-if="it.nobody" nobody title="Unassigned" />
            <component :is="ICONS[it.icon]" v-else-if="it.icon" />
          </span>
          <span class="lbl">{{ it.label }}</span>
        </button>
      </div>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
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
/* A menu of actions has nothing to tick, so its rows start at the edge */
.dk-menu.dk-actions .check {
  display: none;
}
.dk-menu.dk-entering {
  animation: dk-pop-in var(--dur-instant) var(--ease-out);
}
.dk-menu.dk-leaving {
  animation: dk-fade-out 90ms var(--ease) forwards;
}
</style>
