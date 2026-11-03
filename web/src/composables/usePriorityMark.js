import { computed, markRaw, toValue } from 'vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import IconChevronUp from '@/components/icons/IconChevronUp.vue';
import IconCircleSmall from '@/components/icons/IconCircleSmall.vue';
import IconCriticalAlert from '@/components/icons/IconCriticalAlert.vue';
import IconEqual from '@/components/icons/IconEqual.vue';

// The icon of each priority, keyed by its lowercase name. The color of each is the token named in PriorityMark.vue.
const ICONS = {
  critical: markRaw(IconCriticalAlert),
  high: markRaw(IconChevronUp),
  medium: markRaw(IconEqual),
  low: markRaw(IconChevronDown),
  trivial: markRaw(IconCircleSmall),
};

/**
 * The icon and tone that mark a priority.
 *
 * @param {import('vue').MaybeRefOrGetter<string|undefined>} level - A priority in any letter case.
 * @returns {{
 *   icon: import('vue').ComputedRef<object|null>,
 *   tone: import('vue').ComputedRef<string>,
 * }} The level's icon component and its lowercase name, or null and an empty string for a missing or unknown level.
 */
export const usePriorityMark = (level) => {
  const tone = computed(() => {
    const name = String(toValue(level) ?? '').toLowerCase();
    return name in ICONS ? name : '';
  });
  const icon = computed(() => ICONS[tone.value] ?? null);
  return { icon, tone };
};
