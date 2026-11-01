<script setup>
import { useTemplateRef } from 'vue';
import IconCheck from '@/components/icons/IconCheck.vue';
import Avatar from './Avatar.vue';
import PriorityMark from '@/components/ticket/PriorityMark.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import FadeTransition from '@/components/animations/FadeTransition.vue';
import { useDropMenu } from '@/composables/useDropMenu.js';

// A menu that opens under its trigger. Items are { key, label, checked, handle?, type?, prio?, dot?, icon?, danger?,
// role? }. A row leads with one glyph that stays whether or not the item is chosen: a handle gives that person's
// avatar, a type its glyph, a prio (a lowercase priority) its icon, a dot (a color) a status dot, an icon the icon
// component, and the lead slot draws any other from the item's glyph key. A menu whose rows have no glyph has no leading
// slot. The chosen item of a checkbox or radio menu shows a tick in a column at the right end of the row, after the
// label. danger paints the row in the error color. role overrides the menu's role for one row. show(el, opener) opens
// the menu without its trigger and hide closes it. A radio menu steps its choice from the closed trigger, which binds
// keys to its keydown: step is emitted with the new key, and name is what a screen reader hears before the new label.
const props = defineProps({
  items: { type: Array, required: true },
  role: { type: String, default: 'menuitemcheckbox' },
  // A checkbox menu stays open for more picks; a radio menu closes on the pick.
  keepOpen: { type: Boolean, default: true },
  name: { type: String, default: '' },
});
const emit = defineEmits(['pick', 'step']);

const panel = useTemplateRef('panel');
const { open, pos, show, hide, toggle, pick, keydown, triggerKeydown, hasGlyph } = useDropMenu(
  props,
  (key) => emit('pick', key),
  panel,
  (key) => emit('step', key),
);
defineExpose({ show, hide });
</script>

<template>
  <slot name="trigger" :open="open" :toggle="toggle" :keys="triggerKeydown" />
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
          :class="['mi', { 'dk-avatar-row': it.handle || it.nobody, 'dk-danger': it.danger }]"
          type="button"
          :role="it.role || role"
          :aria-checked="(it.role || role) === 'menuitem' ? undefined : it.checked"
          tabindex="-1"
          @click="pick(i)"
        >
          <span v-if="role === 'menuitem' || hasGlyph" class="check">
            <Avatar v-if="it.handle" :handle="it.handle" />
            <Avatar v-else-if="it.nobody" nobody title="Unassigned" />
            <TypeGlyph v-else-if="it.type" :type="it.type" />
            <PriorityMark v-else-if="it.prio" :level="it.prio" />
            <span v-else-if="it.dot" class="status-dot" :style="{ '--dot': it.dot }" aria-hidden="true"></span>
            <component :is="it.icon" v-else-if="it.icon" />
            <slot v-else name="lead" :item="it" />
          </span>
          <span class="lbl">{{ it.label }}</span>
          <span v-if="(it.role || role) !== 'menuitem'" class="tick" aria-hidden="true">
            <IconCheck v-if="it.checked" />
          </span>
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
/* A glyph centers in the fixed slot */
.dk-menu .mi .check {
  --priority-size: 15px;
  align-items: center;
  justify-content: center;
}
.dk-menu .mi.dk-danger {
  color: var(--error);
}
.dk-menu {
  transform-origin: top left;
}
/* A menu of actions has nothing to tick, so a row without an icon starts at the edge */
.dk-menu.dk-actions .check:empty {
  display: none;
}
.dk-menu.dk-entering {
  animation: dk-pop-in var(--dur-instant) var(--ease-out);
}
.dk-menu.dk-leaving {
  animation: dk-fade-out 90ms var(--ease) forwards;
}
</style>
