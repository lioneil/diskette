<script setup>
import { computed, useTemplateRef } from 'vue';
import IconCheck from '@/components/icons/IconCheck.vue';
import IconChevronRight from '@/components/icons/IconChevronRight.vue';
import Avatar from '@/components/images/Avatar.vue';
import Button from '@/components/controls/Button.vue';
import Divider from '@/components/display/Divider.vue';
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Scrim from '@/components/containers/Scrim.vue';
import Block from '@/components/containers/Block.vue';
import Badge from '@/components/feedback/Badge.vue';
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import SheetGrabber from '@/components/containers/SheetGrabber.vue';
import StatusDot from '@/components/feedback/StatusDot.vue';
import { useDropMenu } from '@/composables/useDropMenu.js';
import { makeItemsProps } from '@/props/makeItemsProps.js';

// A menu that opens under its trigger. Items are { key, label, checked, handle?, type?, prio?, dot?, icon?, danger?,
// role?, disabled?, hint?, indent? }. { heading: true, label, detail? } draws a label row, with dimmer text after it,
// that the arrows and a pick skip. indent (1 or 2) steps an item's label in under it. A hint is the tooltip of a
// disabled row, and keeps the full text of a label that is cut. maxWidth caps the panel's width, and a label that does
// not fit is cut with an ellipsis.
// A row leads with one glyph that stays whether or not the item is chosen: a handle gives that person's avatar, a type
// the type slot, a prio (a lowercase priority) the priority slot, a dot (a color) a status dot, an icon the icon
// component, and the lead slot draws any other from the item's glyph key. The type and priority slots receive the item
// as `item` and draw the glyph of a row with a type or a prio. A menu whose rows have no glyph has no leading slot. The
// chosen item of a checkbox or radio menu shows a tick in a column at the right end of the row, after the label. danger
// paints the row in the error color. role overrides the menu's role for one row. show(el, opener) opens the menu
// without its trigger, hide closes it and open says whether it is open. Disabled rows are shown dimmed with their hint
// as a tooltip and are not picked. A radio menu steps its choice from the closed trigger, which binds keys to its
// keydown: step is emitted with the new key, and name is what a screen reader hears before the new label.
// An item with submenu (items of the same shape, usually radio rows) shows a chevron and opens a second panel beside the
// menu, named by submenuLabel. keepOpen on such an item keeps its submenu open after a pick, for more picks. skipStep
// on a row of a radio menu makes the closed trigger's arrows pass over it. An item may also carry a badge, text after
// its label, and { separator: true } draws a line the arrows skip. At desktop width a submenu also opens when the
// pointer rests on its item. At phone width the menu rises as a bottom sheet over a scrim, and a submenu replaces its
// rows. A menu with no items draws one dimmed row of noDataText that a pick skips.
const props = defineProps({
  ...makeItemsProps({
    /** The rows of the menu, and the separators between them. */
    items: { type: /** @type {import('vue').PropType<import('@/composables/useDropMenu.js').MenuItem[]>} */ (Array) },
    /** The key of an item that holds its label. */
    itemTitle: { default: 'label' },
    /** The key of an item that identifies it, which a pick is emitted with. */
    itemValue: { default: 'key' },
  }),
  /** The widest the panel grows: a number is pixels, a string any CSS length. No cap when omitted. */
  maxWidth: { type: [Number, String], default: undefined },
  /** The text of the one row a menu with no items shows. */
  noDataText: { type: String, default: 'No items' },
  /** The role of a row that sets none: `menuitem`, `menuitemcheckbox` or `menuitemradio`. */
  role: { type: String, default: 'menuitemcheckbox' },
  /** Whether the menu stays open after a pick: a checkbox menu stays open for more picks, a radio menu closes. */
  keepOpen: { type: Boolean, default: true },
  /** What a screen reader hears before the new label when a radio menu steps its choice from the closed trigger. */
  name: { type: String, default: '' },
  /** Whether Down on the closed trigger opens the menu, and the arrows do not step the choice. */
  openOnArrow: { type: Boolean, default: false },
});

/**
 * Events the menu sends to the parent.
 *
 * - `pick` is sent with the key of the chosen item.
 * - `step` is sent with the new key when the closed trigger steps a radio menu with the arrow keys.
 *
 * @type {{(e: 'pick', key: string): void, (e: 'step', key: string): void}}
 */
const emit = defineEmits(['pick', 'step']);

const panelSheet = useTemplateRef('panelSheet');
const subPanelSheet = useTemplateRef('subPanelSheet');
const panel = computed(() => panelSheet.value?.$el ?? null);
const subPanel = computed(() => subPanelSheet.value?.$el ?? null);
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
  itemRows,
  subItemRows,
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
const cap = computed(() => (typeof props.maxWidth === 'number' ? `${props.maxWidth}px` : props.maxWidth));
defineExpose({ show, hide, open: isOpen });
</script>

<template>
  <slot name="trigger" :open="isOpen" :toggle="toggle" :keys="triggerKeydown" />
  <Teleport to="body">
    <FadeTransition>
      <Scrim v-if="isOpen && isPhone" class="drop-menu-scrim" />
    </FadeTransition>
    <FadeTransition>
      <Sheet
        v-if="isOpen"
        ref="panelSheet"
        border
        :border-color="isPhone ? 'default' : 'strong'"
        :rounded="isPhone ? 'dialog' : 'button'"
        elevation="float"
        :class="['drop-menu', { 'drop-menu-actions': role === 'menuitem', 'drop-menu-phone': isPhone }]"
        role="menu"
        data-popover="menu"
        :style="
          isPhone
            ? undefined
            : { top: pos.top + 'px', left: pos.left + 'px', maxHeight: pos.maxHeight + 'px', maxWidth: cap }
        "
        @keydown="keydown"
      >
        <Flex direction="column" gap="none">
          <SheetGrabber v-if="isPhone" />
          <template
            v-for="(row, i) in itemRows"
            :key="row.raw.separator ? `separator-${i}` : row.raw.heading ? `heading-${i}` : row.value"
          >
            <Divider v-if="row.raw.separator" class="drop-menu-separator" role="separator" />
            <Flex
              v-else-if="row.raw.heading"
              align="baseline"
              gap="small"
              class="drop-menu-heading"
              role="presentation"
              :title="row.raw.detail || undefined"
            >
              <Flex tag="span" class="drop-menu-heading-label">{{ row.title }}</Flex>
              <Flex v-if="row.raw.detail" tag="span" class="drop-menu-heading-detail">{{ row.raw.detail }}</Flex>
            </Flex>
            <Button
              v-else
              unstyled
              :class="[
                'drop-menu-item',
                {
                  'drop-menu-item-avatar': row.raw.handle || row.raw.nobody,
                  'drop-menu-item-danger': row.raw.danger,
                  'drop-menu-item-disabled': row.raw.disabled,
                  'drop-menu-item-back': row.raw.back,
                  'drop-menu-item-indent-1': row.raw.indent === 1,
                  'drop-menu-item-indent-2': row.raw.indent === 2,
                },
              ]"
              :role="row.raw.role || role"
              :aria-checked="(row.raw.role || role) === 'menuitem' ? undefined : row.raw.checked"
              :aria-disabled="row.raw.disabled ? 'true' : undefined"
              :aria-haspopup="row.raw.submenu ? 'menu' : undefined"
              :aria-expanded="row.raw.submenu ? sub === i : undefined"
              :title="row.raw.hint || undefined"
              tabindex="-1"
              @click="pick(i)"
              @mouseenter="hoverItem(i)"
            >
              <Flex
                tag="span"
                align="center"
                :gap="row.raw.handle || row.raw.nobody ? 'default' : 'small'"
                class="drop-menu-row"
              >
                <Flex
                  v-if="role === 'menuitem' || hasGlyph"
                  tag="span"
                  align="center"
                  justify="center"
                  class="drop-menu-lead"
                >
                  <Avatar v-if="row.raw.handle" :handle="row.raw.handle" :ring="false" />
                  <Avatar v-else-if="row.raw.nobody" nobody :ring="false" title="Unassigned" />
                  <slot v-else-if="row.raw.type" name="type" :item="row.raw" />
                  <slot v-else-if="row.raw.prio" name="priority" :item="row.raw" />
                  <StatusDot v-else-if="row.raw.dot" :bg-color="row.raw.dot" />
                  <component :is="row.raw.icon" v-else-if="row.raw.icon" size="large" />
                  <slot v-else name="lead" :item="row.raw" />
                </Flex>
                <Flex tag="span" inline align="center" gap="small" class="drop-menu-label">
                  <Block tag="span" class="drop-menu-label-text">{{ row.title }}</Block
                  ><Badge v-if="row.raw.badge" color="primary">{{ row.raw.badge }}</Badge></Flex
                >
                <IconChevronRight v-if="row.raw.submenu" size="default" class="drop-menu-chevron" />
                <Flex
                  v-else-if="(row.raw.role || role) !== 'menuitem'"
                  tag="span"
                  align="center"
                  justify="center"
                  class="drop-menu-tick"
                  aria-hidden="true"
                >
                  <IconCheck v-if="row.raw.checked" size="large" />
                </Flex>
              </Flex>
            </Button>
          </template>
          <Button
            v-if="!items.length"
            unstyled
            class="drop-menu-item drop-menu-empty"
            role="menuitem"
            aria-disabled="true"
            tabindex="-1"
          >
            <Flex tag="span" align="center" gap="small" class="drop-menu-row">
              <Block tag="span" class="drop-menu-label-text">{{ noDataText }}</Block>
            </Flex>
          </Button>
        </Flex>
      </Sheet>
    </FadeTransition>
    <FadeTransition>
      <Sheet
        v-if="isOpen && !isPhone && items[sub]?.submenu"
        ref="subPanelSheet"
        border
        border-color="strong"
        rounded="button"
        elevation="float"
        class="drop-menu drop-menu-submenu"
        role="menu"
        data-popover="menu"
        :aria-label="items[sub].submenuLabel"
        :data-side="subPos.side"
        :style="{ top: subPos.top + 'px', left: subPos.left + 'px' }"
        @keydown="keydown"
        @mouseenter="hoverSub"
      >
        <Flex direction="column" gap="none">
          <template v-for="(subRow, j) in subItemRows" :key="subRow.raw.separator ? `separator-${j}` : subRow.value">
            <Divider v-if="subRow.raw.separator" class="drop-menu-separator" role="separator" />
            <Button
              v-else
              unstyled
              :class="['drop-menu-item', { 'drop-menu-item-disabled': subRow.raw.disabled }]"
              :role="subRow.raw.role || 'menuitem'"
              :aria-checked="(subRow.raw.role || 'menuitem') === 'menuitem' ? undefined : subRow.raw.checked"
              :aria-disabled="subRow.raw.disabled ? 'true' : undefined"
              :title="subRow.raw.hint || undefined"
              tabindex="-1"
              @click="pickSub(j)"
            >
              <Flex tag="span" align="center" gap="small" class="drop-menu-row">
                <Flex tag="span" inline align="center" gap="small" class="drop-menu-label">
                  <Block tag="span" class="drop-menu-label-text">{{ subRow.title }}</Block
                  ><Badge v-if="subRow.raw.badge" color="primary">{{ subRow.raw.badge }}</Badge></Flex
                >
                <Flex
                  v-if="subRow.raw.role && subRow.raw.role !== 'menuitem'"
                  tag="span"
                  align="center"
                  justify="center"
                  class="drop-menu-tick"
                  aria-hidden="true"
                >
                  <IconCheck v-if="subRow.raw.checked" size="large" />
                </Flex>
              </Flex>
            </Button>
          </template>
        </Flex>
      </Sheet>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
.drop-menu {
  position: fixed;
  z-index: var(--z-popover);
  min-width: 220px;
  padding: 5px;
  overflow-y: auto;
  transform-origin: top left;
}
.drop-menu.drop-menu-submenu {
  min-width: 200px;
}
.drop-menu .drop-menu-separator {
  margin: 4px 6px;
}
.drop-menu-item {
  width: 100%;
  padding: 7px 10px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  font: inherit;
  font-size: 13px;
  line-height: 1.2;
  text-align: left;
  color: var(--text);
  cursor: pointer;
}
.drop-menu-item:hover,
.drop-menu-item:focus-visible,
.drop-menu-item[aria-expanded='true'] {
  background: var(--hover);
  outline: none;
}
/* An item under a heading steps in by 12px for each level */
.drop-menu-item-indent-1 {
  padding-left: 22px;
}
.drop-menu-item-indent-2 {
  padding-left: 34px;
}
/* A heading row labels the items after it and is not one of them */
.drop-menu-heading {
  min-width: 0;
  padding: 4px 10px 3px;
  font-size: var(--fs-xs);
  color: var(--text-dim);
  white-space: nowrap;
}
.drop-menu-heading-label {
  flex-shrink: 0;
  color: var(--text);
  font-weight: 700;
}
.drop-menu-heading-detail {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.drop-menu-item-disabled {
  color: var(--text-dim);
  opacity: 0.5;
  cursor: not-allowed;
}
.drop-menu-item-disabled:hover {
  background: transparent;
}
/* The row of a menu with no items is dimmed and does nothing; focus shows as the hover tint, as on every row */
.drop-menu-empty {
  color: var(--text-dim);
  cursor: default;
}
.drop-menu-empty:hover {
  background: transparent;
}
.drop-menu-item-danger {
  color: var(--error);
}
.drop-menu-item-back .drop-menu-label {
  font-weight: 600;
}
.drop-menu-label {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
}
.drop-menu-label-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* The leading slot of a menu of choices is as wide on every row, so the labels line up. A menu of actions keeps its glyph's width. */
.drop-menu-lead {
  --priority-size: 15px;
  flex-shrink: 0;
  width: 15px;
  color: var(--accent);
}
.drop-menu:not(.drop-menu-actions) .drop-menu-lead {
  width: 18px;
}
/* An avatar needs a larger slot than a glyph */
.drop-menu .drop-menu-item-avatar .drop-menu-lead {
  width: 24px;
  height: 24px;
}
/* A menu of actions has nothing to tick, so a row without an icon starts at the edge */
.drop-menu-actions .drop-menu-lead:empty {
  display: none;
}
/* A glyph from the lead slot is 18px */
.drop-menu-lead > :slotted(svg) {
  font-size: 18px;
}
/* The tick column ends every row of a menu of choices and is empty on a row that is not chosen */
.drop-menu-tick {
  flex-shrink: 0;
  width: 15px;
  height: 15px;
  color: var(--accent);
}
/* A parent item ends in a chevron */
.drop-menu-chevron {
  flex-shrink: 0;
  color: var(--text-dim);
}
.drop-menu.fade-transition-entering {
  animation: pop-in var(--dur-instant) var(--ease-out);
}
.drop-menu.fade-transition-leaving {
  animation: fade-out 90ms var(--ease) forwards;
}

/* On a phone the menu rises from the bottom of the window over a scrim. Both stay on the popover layer, so a menu
   opened from a dialog covers the dialog. The rows grow to a finger's size. */
.drop-menu-scrim {
  z-index: calc(var(--z-popover) - 1);
}
.drop-menu.drop-menu-phone {
  top: auto;
  right: 0;
  bottom: 0;
  left: 0;
  max-height: 70vh;
  min-width: 0;
  padding: 8px 18px calc(18px + env(safe-area-inset-bottom));
  border-bottom: 0;
  border-bottom-right-radius: 0;
  border-bottom-left-radius: 0;
  box-shadow: 0 -12px 40px rgba(0, 0, 0, 0.18);
}
/* The row's padding adds 14px, which brings the whole row to 44px */
.drop-menu-phone .drop-menu-row {
  min-height: 30px;
}
.drop-menu-phone .drop-menu-item {
  font-size: var(--fs-base);
}
.drop-menu.drop-menu-phone.fade-transition-entering {
  animation: sheet-in var(--dur-slow) var(--ease-out);
}
.drop-menu.drop-menu-phone.fade-transition-leaving {
  animation: sheet-out var(--dur) var(--ease) forwards;
}
</style>
