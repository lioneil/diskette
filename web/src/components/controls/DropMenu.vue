<script setup>
import { useTemplateRef } from 'vue';
import IconCheck from '@/components/icons/IconCheck.vue';
import Avatar from './Avatar.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import FadeTransition from '@/components/animations/FadeTransition.vue';
import { useDropMenu } from '@/composables/useDropMenu.js';

// A menu that opens under its trigger. Items are { key, label, checked, handle?, type?, prio?, dot?, icon?, danger?,
// role? }. A row leads with one glyph, which the tick replaces once the item is chosen: a handle gives that person's
// avatar, a type its glyph, a prio (a lowercase priority) its square, a dot (a color) a status dot, an icon the icon
// component, and the lead slot draws any other from the item's glyph key. danger paints the row in the error color.
// role overrides the menu's role for one row. show(el, opener) opens the menu without its trigger and hide closes it.
// A radio menu steps its choice from the closed trigger, which binds keys to its keydown: step is emitted with the new
// key, and name is what a screen reader hears before the new label.
const props = defineProps({
  items: { type: Array, required: true },
  role: { type: String, default: 'menuitemcheckbox' },
  // A checkbox menu stays open for more picks; a radio menu closes on the pick.
  keepOpen: { type: Boolean, default: true },
  name: { type: String, default: '' },
});
const emit = defineEmits(['pick', 'step']);

const panel = useTemplateRef('panel');
const { open, pos, show, hide, toggle, pick, keydown, triggerKeydown } = useDropMenu(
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
          :class="['mi', { 'dk-lead': it.handle || it.nobody, 'dk-danger': it.danger }]"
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
            <TypeGlyph v-else-if="it.type" :type="it.type" />
            <span v-else-if="it.prio" :class="['prio', it.prio, 'dk-sq']" aria-hidden="true"></span>
            <span v-else-if="it.dot" class="status-dot" :style="{ '--dot': it.dot }" aria-hidden="true"></span>
            <component :is="it.icon" v-else-if="it.icon" />
            <slot v-else name="lead" :item="it" />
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
/* A glyph centers in the fixed slot, and the priority square drops its label gap */
.dk-menu .mi .check {
  align-items: center;
  justify-content: center;
}
.dk-menu .mi .prio.dk-sq {
  gap: 0;
}
.dk-menu .mi .prio.highest {
  color: var(--error);
}
.dk-menu .mi .prio.highest::before {
  border-radius: 50%;
  box-shadow: 0 0 0 2px var(--error-soft);
}
.dk-menu .mi .prio.lowest {
  color: var(--text-dim);
}
.dk-menu .mi .prio.lowest::before {
  border-radius: 50%;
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
