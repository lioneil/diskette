<script setup>
import { computed, useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';
import Divider from '@/components/display/Divider.vue';
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Scrim from '@/components/containers/Scrim.vue';
import DropMenuList from '@/components/containers/DropMenuList.vue';
import DropMenuRow from '@/components/containers/DropMenuRow.vue';
import Flex from '@/components/containers/Flex.vue';
import SearchInput from '@/components/controls/SearchInput.vue';
import Sheet from '@/components/containers/Sheet.vue';
import SheetGrabber from '@/components/containers/SheetGrabber.vue';
import { useDropMenu } from '@/composables/useDropMenu.js';
import { makeItemsProps } from '@/props/makeItemsProps.js';
import { makeSelectAllProps } from '@/props/makeSelectAllProps.js';
import { makeSearchableProps } from '@/props/makeSearchableProps.js';

// A menu that opens under its trigger. Items are { key, label, checked, handle?, type?, prio?, dot?, icon?, danger?,
// role?, disabled?, hint?, indent? }. { heading: true, label, detail? } draws a label row, with dimmer text after it,
// that the arrows and a pick skip. indent (1 or 2) steps an item's label in under it. A hint is the tooltip of a
// disabled row, and keeps the full text of a label that is cut. maxWidth caps the panel's width; with none, the panel is
// capped at the window less 8px on each side. A label that does not fit is cut with an ellipsis, and its full text is
// the row's title when the pointer enters the row.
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
// A searchable menu draws a search field above its rows, named by searchAriaLabel, and moves the role menu and the
// ariaLabel from the panel to the list under the field, so only the list scrolls. A query narrows the rows, and a query
// that matches none shows a dimmed No matches row that the arrows skip: after the pinned rows and a separator in a
// checkbox menu, before them in a radio menu. A searchable checkbox menu opens with a Select all row that sends
// pickAll with the keys it ticks. A menu that is not searchable draws no field and no extra wrapper, and has the Select
// all row only with selectAll.
// The prepend-item slot draws content above the rows, inside the list, and receives phone, whether the menu is the
// phone's bottom sheet. An item with kbd (the keys of a shortcut, as KeyCombo takes them) ends its row in key caps, and
// an item with href is a row that opens that address in a new tab. Up and Down on the closed trigger of a menu of
// actions, which binds keys to its keydown, open the menu on its last and its first row.
const props = defineProps({
  ...makeSearchableProps(),
  ...makeSelectAllProps(),
  ...makeItemsProps({
    /** The rows of the menu, and the separators between them. */
    items: () => /** @type {import('@/composables/useDropMenu.js').MenuItem[]} */ ([]),
    /** The key of an item that holds its label. */
    itemTitle: 'label',
    /** The key of an item that identifies it, which a pick is emitted with. */
    itemValue: 'key',
  }),
  /** The widest the panel grows: a number is pixels, a string any CSS length. When omitted, the panel is capped at the window less 8px on each side. */
  maxWidth: { type: [Number, String], default: undefined },
  /** The text of the one row a menu with no items shows. */
  noDataText: { type: String, default: 'No items' },
  /** The role of a row that sets none: `menuitem`, `menuitemcheckbox` or `menuitemradio`. */
  role: { type: String, default: 'menuitemcheckbox' },
  /** Whether the menu stays open after a pick: a checkbox menu stays open for more picks, a radio menu closes. */
  keepOpen: { type: Boolean, default: true },
  /** The accessible name, which a caller writes as `aria-label`, bound on the menu's panel; the panel has none when empty. */
  ariaLabel: { type: String, default: '' },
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
 * - `pickAll` is sent with the keys of every item the Select all row ticks and whether to tick them, when that row of a
 *   checkbox menu is picked.
 *
 * @type {{(e: 'pick', key: string): void, (e: 'step', key: string): void, (e: 'pickAll', keys: string[], checked: boolean): void}}
 */
const emit = defineEmits(['pick', 'step', 'pickAll']);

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
  subHasGlyph,
  isPhone,
  itemRows,
  subItemRows,
  sub,
  subPos,
  hoverItem,
  hoverSub,
  query,
  hasNoMatches,
} = useDropMenu(
  props,
  (key) => emit('pick', key),
  panel,
  (key) => emit('step', key),
  subPanel,
  (keys, checked) => emit('pickAll', keys, checked),
);
const cap = computed(() => (typeof props.maxWidth === 'number' ? `${props.maxWidth}px` : props.maxWidth));
defineExpose({ show, hide, open: isOpen });
</script>

<template>
  <slot :keys="triggerKeydown" :open="isOpen" :toggle="toggle" name="trigger" />
  <Teleport to="body">
    <FadeTransition>
      <Scrim v-if="isOpen && isPhone" class="drop-menu-scrim" />
    </FadeTransition>
    <FadeTransition>
      <Sheet
        v-if="isOpen"
        ref="panelSheet"
        :aria-label="searchable ? undefined : ariaLabel || undefined"
        :border-color="isPhone ? 'default' : 'strong'"
        :class="[
          'drop-menu',
          { 'drop-menu-actions': role === 'menuitem', 'drop-menu-phone': isPhone, 'drop-menu-searchable': searchable },
        ]"
        :role="searchable ? undefined : 'menu'"
        :rounded="isPhone ? 'dialog' : 'button'"
        :style="
          isPhone
            ? undefined
            : { top: pos.top + 'px', left: pos.left + 'px', maxHeight: pos.maxHeight + 'px', maxWidth: cap }
        "
        border
        data-popover="menu"
        elevation="float"
        @keydown="keydown"
      >
        <Flex :class="{ 'drop-menu-body': searchable }" direction="column" gap="none">
          <SheetGrabber v-if="isPhone" />
          <SearchInput
            v-if="searchable"
            v-model="query"
            :aria-label="searchAriaLabel"
            :placeholder="searchAriaLabel"
            :shortcut="false"
            class="drop-menu-search"
            clearable
            size="small"
          />
          <DropMenuList :aria-label="ariaLabel" :scrolls="searchable">
            <Block v-if="$slots['prepend-item']" role="presentation"
              ><slot :phone="isPhone" name="prepend-item"
            /></Block>
            <template v-if="hasNoMatches && role === 'menuitemradio'">
              <DropMenuRow
                :phone="isPhone"
                :row="{ label: 'No matches' }"
                class="drop-menu-empty"
                role="presentation"
                title="No matches"
              />
              <Divider v-if="itemRows.length" class="drop-menu-separator" role="separator" />
            </template>
            <template
              v-for="(row, i) in itemRows"
              :key="
                row.raw.separator
                  ? `separator-${i}`
                  : row.raw.heading
                    ? `heading-${i}`
                    : row.raw.bulk
                      ? `bulk-${i}`
                      : row.value
              "
            >
              <Divider v-if="row.raw.separator" class="drop-menu-separator" role="separator" />
              <Flex
                v-else-if="row.raw.heading"
                :title="row.raw.detail || undefined"
                align="baseline"
                class="drop-menu-heading"
                gap="small"
                role="presentation"
              >
                <Flex class="drop-menu-heading-label" tag="span">{{ row.title }}</Flex>
                <Flex v-if="row.raw.detail" class="drop-menu-heading-detail" tag="span">{{ row.raw.detail }}</Flex>
              </Flex>
              <DropMenuRow
                v-else
                :actions="role === 'menuitem'"
                :expanded="row.raw.submenu ? sub === i : undefined"
                :lead="role === 'menuitem' || hasGlyph"
                :phone="isPhone"
                :role="row.raw.role || role"
                :row="row.raw"
                :title="row.title"
                @click="pick(i)"
                @mouseenter="hoverItem(i)"
              >
                <template #type="{ item }"><slot :item="item" name="type" /></template>
                <template #priority="{ item }"><slot :item="item" name="priority" /></template>
                <template #lead="{ item }"><slot :item="item" name="lead" /></template>
              </DropMenuRow>
            </template>
            <template v-if="hasNoMatches && role !== 'menuitemradio'">
              <Divider v-if="itemRows.length" class="drop-menu-separator" role="separator" />
              <DropMenuRow
                :phone="isPhone"
                :row="{ label: 'No matches' }"
                class="drop-menu-empty"
                role="presentation"
                title="No matches"
              />
            </template>
            <DropMenuRow
              v-if="!items.length"
              :phone="isPhone"
              :row="{ label: noDataText }"
              :title="noDataText"
              aria-disabled="true"
              class="drop-menu-empty"
              role="menuitem"
            />
          </DropMenuList>
        </Flex>
      </Sheet>
    </FadeTransition>
    <FadeTransition>
      <Sheet
        v-if="isOpen && !isPhone && items[sub]?.submenu"
        ref="subPanelSheet"
        :aria-label="items[sub].submenuLabel"
        :data-side="subPos.side"
        :style="{ top: subPos.top + 'px', left: subPos.left + 'px' }"
        border
        border-color="strong"
        class="drop-menu drop-menu-submenu"
        data-popover="menu"
        elevation="float"
        role="menu"
        rounded="button"
        @keydown="keydown"
        @mouseenter="hoverSub"
      >
        <Flex direction="column" gap="none">
          <template v-for="(subRow, j) in subItemRows" :key="subRow.raw.separator ? `separator-${j}` : subRow.value">
            <Divider v-if="subRow.raw.separator" class="drop-menu-separator" role="separator" />
            <DropMenuRow
              v-else
              :lead="subHasGlyph"
              :role="subRow.raw.role || 'menuitem'"
              :row="subRow.raw"
              :title="subRow.title"
              @click="pickSub(j)"
            >
              <template #type="{ item }"><slot :item="item" name="type" /></template>
              <template #priority="{ item }"><slot :item="item" name="priority" /></template>
              <template #lead="{ item }"><slot :item="item" name="lead" /></template>
            </DropMenuRow>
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
  /* The room the placement leaves, 8px on each side; a maxWidth prop wins through the inline style */
  max-width: calc(100vw - 2 * var(--space-2));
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
/* A searchable menu keeps its field in view: the panel does not scroll, only the list under the field does */
.drop-menu.drop-menu-searchable {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.drop-menu-body {
  flex: 1;
  min-height: 0;
}
/* The field draws at full width; auto lets the column stretch it inside its side margins */
.drop-menu-search {
  flex-shrink: 0;
  width: auto;
  margin: 3px 3px 5px;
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
/* The row of a menu with no items is dimmed and does nothing; focus shows as the hover tint, as on every row */
.drop-menu .drop-menu-empty {
  color: var(--text-dim);
  cursor: default;
}
.drop-menu .drop-menu-empty:hover {
  background: transparent;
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
  max-width: none;
  padding: 8px 18px calc(18px + env(safe-area-inset-bottom));
  border-bottom: 0;
  border-bottom-right-radius: 0;
  border-bottom-left-radius: 0;
  box-shadow: 0 -12px 40px rgba(0, 0, 0, 0.18);
}
.drop-menu.drop-menu-phone .drop-menu-search {
  margin: var(--space-2) 0;
}
.drop-menu.drop-menu-phone.fade-transition-entering {
  animation: sheet-in var(--dur-slow) var(--ease-out);
}
.drop-menu.drop-menu-phone.fade-transition-leaving {
  animation: sheet-out var(--dur) var(--ease) forwards;
}
</style>
