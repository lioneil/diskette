<script setup>
import { useTemplateRef } from 'vue';
import IconCheck from '@/components/icons/IconCheck.vue';
import IconChevronRight from '@/components/icons/IconChevronRight.vue';
import Avatar from '@/components/images/Avatar.vue';
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Scrim from '@/components/containers/Scrim.vue';
import Badge from '@/components/feedback/Badge.vue';
import Flex from '@/components/containers/Flex.vue';
import StatusDot from '@/components/feedback/StatusDot.vue';
import { useDropMenu } from '@/composables/useDropMenu.js';

// A menu that opens under its trigger. Items are { key, label, checked, handle?, type?, prio?, dot?, icon?, danger?,
// role?, disabled?, hint? }. A row leads with one glyph that stays whether or not the item is chosen: a handle gives that person's
// avatar, a type the type slot, a prio (a lowercase priority) the priority slot, a dot (a color) a status dot, an icon the icon
// component, and the lead slot draws any other from the item's glyph key. The type and priority slots receive the item as `item` and draw the glyph of a row with a type or a prio. A menu whose rows have no glyph has no leading
// slot. The chosen item of a checkbox or radio menu shows a tick in a column at the right end of the row, after the
// label. danger paints the row in the error color. role overrides the menu's role for one row. show(el, opener) opens
// the menu without its trigger, hide closes it and open says whether it is open. Disabled rows are shown dimmed with their hint as a tooltip and are
// not picked. A radio menu steps its choice from the closed trigger, which binds
// keys to its keydown: step is emitted with the new key, and name is what a screen reader hears before the new label.
// An item with submenu (items of the same shape, usually radio rows) shows a chevron and opens a second panel beside the
// menu, named by submenuLabel. An item may also carry a badge, text after its label, and { separator: true } draws a
// line the arrows skip. At desktop width a submenu also opens when the pointer rests on its item. At phone width the menu rises as a bottom sheet over a scrim, and a submenu replaces its rows.
const props = defineProps({
  items: {
    type: /** @type {import('vue').PropType<import('@/composables/useDropMenu.js').MenuItem[]>} */ (Array),
    required: true,
  },
  role: { type: String, default: 'menuitemcheckbox' },
  // A checkbox menu stays open for more picks; a radio menu closes on the pick.
  keepOpen: { type: Boolean, default: true },
  name: { type: String, default: '' },
});
const emit = defineEmits(['pick', 'step']);

const panel = useTemplateRef('panel');
const subPanel = useTemplateRef('subPanel');
const {
  isOpen,
  pos,
  show,
  hide,
  toggle,
  pick,
  pickSub,
  keydown,
  triggerKeydown,
  hasGlyph,
  isPhone,
  view,
  sub,
  subPos,
  hoverItem,
  hoverSub,
} = useDropMenu(
  props,
  (key) => emit('pick', key),
  panel,
  (key) => emit('step', key),
  subPanel,
);
defineExpose({ show, hide, open: isOpen });
</script>

<template>
  <slot name="trigger" :open="isOpen" :toggle="toggle" :keys="triggerKeydown" />
  <Teleport to="body">
    <FadeTransition>
      <Scrim v-if="isOpen && isPhone" class="drop-menu-scrim" />
    </FadeTransition>
    <FadeTransition>
      <div
        v-if="isOpen"
        ref="panel"
        :class="['menu-panel', 'dk-menu', { 'dk-actions': role === 'menuitem', 'bottom-sheet': isPhone }]"
        role="menu"
        data-popover="menu"
        :style="isPhone ? undefined : { top: pos.top + 'px', left: pos.left + 'px', maxHeight: pos.maxHeight + 'px' }"
        @keydown="keydown"
      >
        <div v-if="isPhone" class="grabber" aria-hidden="true"></div>
        <template v-for="(it, i) in view" :key="it.separator ? `separator-${i}` : it.key">
          <div v-if="it.separator" class="sep" role="separator"></div>
          <button
            v-else
            :class="[
              'mi',
              {
                'dk-avatar-row': it.handle || it.nobody,
                'dk-danger': it.danger,
                'dk-disabled': it.disabled,
                back: it.back,
              },
            ]"
            type="button"
            :role="it.role || role"
            :aria-checked="(it.role || role) === 'menuitem' ? undefined : it.checked"
            :aria-disabled="it.disabled ? 'true' : undefined"
            :aria-haspopup="it.submenu ? 'menu' : undefined"
            :aria-expanded="it.submenu ? sub === i : undefined"
            :title="it.hint || undefined"
            tabindex="-1"
            @click="pick(i)"
            @mouseenter="hoverItem(i)"
          >
            <span v-if="role === 'menuitem' || hasGlyph" class="check drop-menu-lead">
              <Avatar v-if="it.handle" :handle="it.handle" />
              <Avatar v-else-if="it.nobody" nobody title="Unassigned" />
              <slot v-else-if="it.type" name="type" :item="it" />
              <slot v-else-if="it.prio" name="priority" :item="it" />
              <StatusDot v-else-if="it.dot" :color="it.dot" />
              <component :is="it.icon" v-else-if="it.icon" class="drop-menu-icon" />
              <slot v-else name="lead" :item="it" />
            </span>
            <Flex tag="span" inline align="center" gap="small" class="lbl"
              >{{ it.label }}<Badge v-if="it.badge" variant="soft">{{ it.badge }}</Badge></Flex
            >
            <IconChevronRight v-if="it.submenu" class="dk-chevron" />
            <span v-else-if="(it.role || role) !== 'menuitem'" class="tick" aria-hidden="true">
              <IconCheck v-if="it.checked" class="drop-menu-tick-icon" />
            </span>
          </button>
        </template>
      </div>
    </FadeTransition>
    <FadeTransition>
      <div
        v-if="isOpen && !isPhone && items[sub]?.submenu"
        ref="subPanel"
        class="menu-panel dk-menu dk-submenu"
        role="menu"
        data-popover="menu"
        :aria-label="items[sub].submenuLabel"
        :data-side="subPos.side"
        :style="{ top: subPos.top + 'px', left: subPos.left + 'px' }"
        @keydown="keydown"
        @mouseenter="hoverSub"
      >
        <template v-for="(child, j) in items[sub].submenu" :key="child.separator ? `separator-${j}` : child.key">
          <div v-if="child.separator" class="sep" role="separator"></div>
          <button
            v-else
            :class="['mi', { 'dk-disabled': child.disabled }]"
            type="button"
            :role="child.role || 'menuitem'"
            :aria-checked="(child.role || 'menuitem') === 'menuitem' ? undefined : child.checked"
            :aria-disabled="child.disabled ? 'true' : undefined"
            :title="child.hint || undefined"
            tabindex="-1"
            @click="pickSub(j)"
          >
            <Flex tag="span" inline align="center" gap="small" class="lbl"
              >{{ child.label }}<Badge v-if="child.badge" variant="soft">{{ child.badge }}</Badge></Flex
            >
            <span v-if="child.role && child.role !== 'menuitem'" class="tick" aria-hidden="true">
              <IconCheck v-if="child.checked" class="drop-menu-tick-icon" />
            </span>
          </button>
        </template>
      </div>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
.dk-menu .mi .avatar {
  box-shadow: none;
}

/* The leading slot of a menu of choices is as wide on every row, so the labels line up. A menu of actions keeps Gesso's width. */
.dk-menu:not(.dk-actions) .mi .check {
  width: 18px;
}
/* An avatar needs a larger slot and a wider gap than a glyph */
.dk-menu .mi.dk-avatar-row {
  gap: 10px;
}
.dk-menu .mi.dk-avatar-row .check {
  width: 24px;
  height: 24px;
}
/* The tick column ends every row of a menu of choices and is empty on a row that is not chosen */
.dk-menu .mi .tick {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 15px;
  height: 15px;
  color: var(--accent);
}
/* A row's icon, from its item or from the lead slot, and the tick are 18px */
.drop-menu-icon,
.drop-menu-lead > :slotted(svg),
.drop-menu-tick-icon {
  font-size: 18px;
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
  overflow-y: auto;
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

/* On a phone the menu rises from the bottom of the window over a scrim. Both stay on the popover layer, so a menu
   opened from a dialog covers the dialog. The rows grow to a finger's size. */
.drop-menu-scrim {
  z-index: calc(var(--z-popover) - 1);
}
.dk-menu.bottom-sheet {
  top: auto;
  right: 0;
  bottom: 0;
  left: 0;
  max-height: 70vh;
  min-width: 0;
  padding-bottom: calc(18px + env(safe-area-inset-bottom));
}
.dk-menu.bottom-sheet .grabber {
  flex-shrink: 0;
}
.dk-menu.bottom-sheet .mi {
  min-height: 44px;
  font-size: var(--fs-base);
}
.dk-menu.bottom-sheet.dk-entering {
  animation: dk-sheet-in var(--dur-slow) var(--ease-out);
}
.dk-menu.bottom-sheet.dk-leaving {
  animation: dk-sheet-out var(--dur) var(--ease) forwards;
}
/* A parent item ends in a chevron */
.dk-menu .mi .dk-chevron {
  flex-shrink: 0;
  color: var(--text-dim);
  font-size: 16px;
}
.dk-menu .mi.back .lbl {
  font-weight: 600;
}
.dk-menu.dk-submenu {
  min-width: 200px;
}
.dk-menu .mi.dk-disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
