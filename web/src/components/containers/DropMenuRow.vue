<script setup>
import { useTemplateRef } from 'vue';
import IconCheck from '@/components/icons/IconCheck.vue';
import IconChevronRight from '@/components/icons/IconChevronRight.vue';
import IconExternalLink from '@/components/icons/IconExternalLink.vue';
import Avatar from '@/components/images/Avatar.vue';
import Block from '@/components/containers/Block.vue';
import Button from '@/components/controls/Button.vue';
import Checkbox from '@/components/controls/Checkbox.vue';
import Badge from '@/components/feedback/Badge.vue';
import Flex from '@/components/containers/Flex.vue';
import KeyCombo from '@/components/display/KeyCombo.vue';
import VisuallyHidden from '@/components/display/VisuallyHidden.vue';
import StatusDot from '@/components/feedback/StatusDot.vue';
import { useCutTitle } from '@/composables/useCutTitle.js';
import { useKeyShortcuts } from '@/composables/useKeyShortcuts.js';

// One row of a DropMenu panel, in the main panel and in the submenu panel. A row leads with one glyph: a handle gives
// that person's avatar, a type the type slot, a prio the priority slot, a dot a status dot, an icon the icon
// component, and the lead slot draws any other. A checkbox row starts with a display only native box that follows the
// row's checked state, mixed included; the row is the menuitemcheckbox, so the box takes no pointer or focus. The row
// ends in a chevron when it opens a submenu, and in a tick column when its role is a radio. The panel listens for the
// row's click and pointer events on the row itself. A row with kbd ends in that shortcut's key caps. A row with href is an
// anchor that opens the address in a new tab, and ends in an external link icon after a hidden note for a screen reader.
const props = defineProps({
  /** The item the row draws: `{ key, label, checked, handle, nobody, type, prio, dot, icon, danger, disabled, back, indent, hint, badge, note, kbd, href, bulk, submenu }`. */
  row: { type: Object, required: true },
  /** The label of the row. */
  title: { type: String, default: '' },
  /** The role of the row: `menuitem`, `menuitemcheckbox` or `menuitemradio`. */
  role: { type: String, default: 'menuitem' },
  /** Whether the row draws a leading slot. A panel whose rows have no glyph leaves it out, so labels start at the edge. */
  lead: { type: Boolean, default: false },
  /** Whether the panel is a menu of actions, which has nothing to tick and keeps a glyph at its own width. */
  actions: { type: Boolean, default: false },
  /** Whether the panel is the phone's bottom sheet, whose rows grow to a finger's size. */
  phone: { type: Boolean, default: false },
  /** Whether the submenu the row opens is open, for a row that opens one. */
  expanded: { type: Boolean, default: undefined },
});

// A screen reader hears the shortcut as the row's keyboard shortcut, in place of the key caps, which are hidden from it.
const { keyShortcuts } = useKeyShortcuts(() => props.row.kbd);

const labelText = useTemplateRef('labelText');
// A hint is the row's tooltip. A row without one shows the full text of a cut label, measured when the pointer enters the row.
const { title: tooltip, measure } = useCutTitle(
  () => labelText.value?.$el,
  () => props.title,
  () => props.row.hint,
);
</script>

<template>
  <Button
    unstyled
    :class="[
      'drop-menu-row',
      {
        'drop-menu-row-avatar': row.handle || row.nobody,
        'drop-menu-row-danger': row.danger,
        'drop-menu-row-disabled': row.disabled,
        'drop-menu-row-back': row.back,
        'drop-menu-row-indent-1': row.indent === 1,
        'drop-menu-row-indent-2': row.indent === 2,
        'drop-menu-row-actions': actions,
        'drop-menu-row-phone': phone,
      },
    ]"
    :role="role"
    :aria-checked="role === 'menuitem' ? undefined : row.checked"
    :aria-disabled="row.disabled ? 'true' : undefined"
    :aria-keyshortcuts="keyShortcuts"
    :aria-haspopup="row.submenu ? 'menu' : undefined"
    :aria-expanded="row.submenu ? expanded : undefined"
    :title="tooltip"
    :href="row.href"
    :target="row.href ? '_blank' : undefined"
    :rel="row.href ? 'noopener' : undefined"
    tabindex="-1"
    @mouseenter="measure"
  >
    <Flex tag="span" align="center" :gap="row.handle || row.nobody ? 'default' : 'small'" class="drop-menu-row-content">
      <Checkbox
        v-if="role === 'menuitemcheckbox'"
        class="drop-menu-row-box"
        :model-value="row.checked === true"
        :indeterminate="row.checked === 'mixed'"
        hide-details
        aria-hidden="true"
        inert
        tabindex="-1"
      />
      <Flex v-if="lead" tag="span" align="center" justify="center" class="drop-menu-row-lead">
        <Avatar v-if="row.handle" :handle="row.handle" :ring="false" />
        <Avatar v-else-if="row.nobody" nobody :ring="false" title="Unassigned" />
        <slot v-else-if="row.type" name="type" :item="row" />
        <slot v-else-if="row.prio" name="priority" :item="row" />
        <StatusDot v-else-if="row.dot" :bg-color="row.dot" />
        <component :is="row.icon" v-else-if="row.icon" size="large" />
        <slot v-else name="lead" :item="row" />
      </Flex>
      <Flex tag="span" inline align="center" gap="small" class="drop-menu-row-label">
        <Block ref="labelText" tag="span" class="drop-menu-row-label-text">{{ title }}</Block><Badge
          v-if="row.badge"
          color="primary"
          >{{ row.badge }}</Badge
        ></Flex
      ><VisuallyHidden v-if="row.href"> (opens in a new tab)</VisuallyHidden>
      <Block v-if="row.note" tag="span" class="drop-menu-row-note">{{ row.note }}</Block>
      <KeyCombo v-if="row.kbd" :keys="row.kbd" class="drop-menu-row-keys" aria-hidden="true" />
      <IconExternalLink v-if="row.href" size="default" class="drop-menu-row-external" />
      <IconChevronRight v-if="row.submenu" size="default" class="drop-menu-row-chevron" />
      <Flex
        v-else-if="role === 'menuitemradio'"
        tag="span"
        align="center"
        justify="center"
        class="drop-menu-row-tick"
        aria-hidden="true"
      >
        <IconCheck v-if="row.checked" size="large" />
      </Flex>
    </Flex>
  </Button>
</template>

<style scoped>
.drop-menu-row {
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
  text-decoration: none;
  cursor: pointer;
}
.drop-menu-row:hover,
.drop-menu-row:focus-visible,
.drop-menu-row[aria-expanded='true'] {
  background: var(--hover);
  outline: none;
}
/* An item under a heading steps in by 12px for each level */
.drop-menu-row-indent-1 {
  padding-left: 22px;
}
.drop-menu-row-indent-2 {
  padding-left: 34px;
}
.drop-menu-row-disabled {
  color: var(--text-dim);
  opacity: 0.5;
  cursor: not-allowed;
}
.drop-menu-row-disabled:hover {
  background: transparent;
}
.drop-menu-row-danger {
  color: var(--error);
}
.drop-menu-row-back .drop-menu-row-label {
  font-weight: 600;
}
.drop-menu-row-label {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
}
.drop-menu-row-label-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* The leading slot of a menu of choices is as wide on every row, so the labels line up. A menu of actions keeps its glyph's width. */
.drop-menu-row-lead {
  --priority-size: 15px;
  flex-shrink: 0;
  width: 18px;
  color: var(--accent);
}
.drop-menu-row-actions .drop-menu-row-lead {
  width: 15px;
}
/* An avatar needs a larger slot than a glyph */
.drop-menu-row-avatar .drop-menu-row-lead {
  width: 24px;
  height: 24px;
}
/* A menu of actions has nothing to tick, so a row without an icon starts at the edge */
.drop-menu-row-actions .drop-menu-row-lead:empty {
  display: none;
}
/* A glyph from the lead slot is 18px */
.drop-menu-row-lead > :slotted(svg) {
  font-size: 18px;
}
/* The box only shows the row's state, and a click on it reaches the row */
.drop-menu-row-box {
  flex-shrink: 0;
  pointer-events: none;
}
/* The note is dim text after the label, as a match count */
.drop-menu-row-note {
  flex-shrink: 0;
  margin-left: auto;
  color: var(--text-dim);
  font-size: var(--fs-xs);
  font-variant-numeric: tabular-nums;
}
/* A row's shortcut is drawn at its end */
.drop-menu-row-keys {
  flex-shrink: 0;
  margin-left: auto;
}
/* A link row ends in the external link icon */
.drop-menu-row-external {
  flex-shrink: 0;
  margin-left: auto;
  color: var(--text-dim);
}
/* The tick column ends every row of a radio menu and is empty on a row that is not chosen */
.drop-menu-row-tick {
  flex-shrink: 0;
  width: 15px;
  height: 15px;
  color: var(--accent);
}
/* A parent item ends in a chevron */
.drop-menu-row-chevron {
  flex-shrink: 0;
  color: var(--text-dim);
}

.drop-menu-row-phone {
  font-size: var(--fs-base);
}
/* The row's padding adds 14px, which brings the whole row to 44px */
.drop-menu-row-phone .drop-menu-row-content {
  min-height: 30px;
}
</style>
