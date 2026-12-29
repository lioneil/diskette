import { computed, effectScope, ref, watch } from 'vue';
import IconColumns3 from '@/components/icons/IconColumns3.vue';
import IconFolder from '@/components/icons/IconFolder.vue';
import IconInfo from '@/components/icons/IconInfo.vue';
import IconServer from '@/components/icons/IconServer.vue';
import IconSparkles from '@/components/icons/IconSparkles.vue';
import IconSun from '@/components/icons/IconSun.vue';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useNewVersion } from '@/composables/useNewVersion.js';
import { useSettingsModal } from '@/composables/useSettingsModal.js';

const CATEGORIES = [
  { key: 'appearance', title: 'Appearance', icon: IconSun },
  { key: 'board', title: 'Board', icon: IconColumns3 },
  { key: 'project', title: 'Project', icon: IconFolder },
  { key: 'details', title: 'This board', icon: IconServer },
  { key: 'about', title: 'About', icon: IconInfo },
];

const chosen = ref(CATEGORIES[0].key);
// A phone shows either the list of categories or the chosen one. A wider window shows both, so this is off there.
const isListShown = ref(false);
// The dialog's title on a phone, where the header names what is on screen.
const heading = computed(() =>
  isListShown.value ? 'Settings' : categories.value.find((category) => category.key === chosen.value)?.title,
);

/** @type {import('vue').EffectScope | undefined} */
let scope;
/** @type {import('vue').Ref<boolean>} */
let isPhone;
// The fixed categories, and New version after them while a newer release is known.
/** @type {import('vue').ComputedRef<{ key: string, title: string, icon: import('vue').Component, unread?: boolean }[]>} */
let categories;

/** Watches the window's width, each opening of Settings and the newer release, once, inside the detached scope. */
const wire = () => {
  isPhone = useMediaQuery('(max-width: 760px)');
  const { newerVersion, isUnread } = useNewVersion();
  categories = computed(() =>
    newerVersion.value
      ? [...CATEGORIES, { key: 'news', title: 'New version', icon: IconSparkles, unread: isUnread.value }]
      : CATEGORIES,
  );
  // The category goes with the news, and About, which says what is running, takes its place.
  watch(
    newerVersion,
    (newer) => {
      if (!newer && chosen.value === 'news') chosen.value = 'about';
    },
    { flush: 'sync' },
  );
  // A window that grows shows the chosen category, and keeps showing it when it narrows again.
  watch(isPhone, (narrow) => {
    if (!narrow) isListShown.value = false;
  });
  // Settings opens on the named category, else on the first one, which a phone lists before showing it.
  watch(
    useSettingsModal().asked,
    ({ category }) => {
      chosen.value = category ?? CATEGORIES[0].key;
      isListShown.value = isPhone.value && !category;
    },
    { immediate: true, flush: 'sync' },
  );
};

/** Shows a category, in place of the list on a phone. */
const choose = (key) => {
  chosen.value = key;
  isListShown.value = false;
};

/** Goes back to the list of categories, on a phone. */
const showList = () => {
  isListShown.value = true;
};

/** Moves to the previous or next category on Up and Down, going round at the ends, or to either end on Home and End. */
const onKeydown = (e) => {
  const count = categories.value.length;
  const at = categories.value.findIndex((category) => category.key === chosen.value);
  const to = { ArrowDown: (at + 1) % count, ArrowUp: (at + count - 1) % count, Home: 0, End: count - 1 }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  e.stopPropagation();
  choose(categories.value[to].key);
};

/**
 * Provides the categories of the Settings dialog, which one is chosen and, on a phone, whether the list of them is on
 * screen.
 *
 * @returns {{
 *   categories: import('vue').ComputedRef<{ key: string, title: string, icon: import('vue').Component, unread?: boolean }[]>,
 *   chosen: import('vue').Ref<string>,
 *   isPhone: import('vue').Ref<boolean>,
 *   isListShown: import('vue').Ref<boolean>,
 *   heading: import('vue').ComputedRef<string | undefined>,
 *   choose: (key: string) => void,
 *   showList: () => void,
 *   onKeydown: (e: globalThis.KeyboardEvent) => void,
 * }} The categories in order, the chosen one's key, whether the window is a phone's, whether the phone's list is on
 *   screen, the title over what the phone shows, the function that shows a category, the function that goes
 *   back to the phone's list, and the keydown handler of the sidebar's tabs.
 */
export const useSettingsCategories = () => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }
  return { categories, chosen, isPhone, isListShown, heading, choose, showList, onKeydown };
};
