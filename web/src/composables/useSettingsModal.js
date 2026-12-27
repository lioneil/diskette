import { computed, shallowRef } from 'vue';
import { useFormat } from '@/composables/useFormat.js';
import { useMeta } from '@/composables/useMeta.js';
import { useOverlay } from '@/composables/useOverlay.js';

// What the latest opening asked for. It is a new object each time, so asking for the same category again counts.
const asked = shallowRef(/** @type {{ category?: string }} */ ({}));

/** The words after the handle in the You are row, by where the identity came from, as diskette whoami prints them. */
const SOURCE_TEXT = {
  team: 'the team member matching your git user',
  git: 'from your git user',
  machine: 'from your machine login',
};

/**
 * Provides the Settings modal: its open state, where the board is served and the line naming the project's keys. The
 * same key closes it again; over another dialog it does nothing.
 *
 * @returns {{
 *   isOpen: import('vue').ComputedRef<boolean>,
 *   address: import('vue').ComputedRef<string>,
 *   keysLine: import('vue').ComputedRef<string>,
 *   identityLine: import('vue').ComputedRef<string>,
 *   asked: import('vue').ShallowRef<{ category?: string }>,
 *   open: (category?: string) => void,
 *   close: () => void,
 *   toggle: () => void,
 * }} Whether the modal is open, where the board is served (shown under This board), the project's keys as a phrase
 *   (the default marked "(default)" when there are several, empty before the project loads), the You are row's text
 *   when the identity came from the team, git or the machine login (the handle and where it came from, with ", not on
 *   the team" when the handle is not a member, empty otherwise), what the latest opening asked for, the function that
 *   opens it (on the named category, else on the first), the function that closes it, and the function that closes it when open and opens it when no dialog is.
 */
export const useSettingsModal = () => {
  const { active, open: openOverlay, close: closeOverlay } = useOverlay();
  const { meta } = useMeta();
  const { listed } = useFormat();
  const isOpen = computed(() => active.value === 'settings');
  const open = (category) => {
    asked.value = { category };
    openOverlay('settings');
  };
  const close = () => closeOverlay();
  // Where the board is served, shown under This board.
  const address = computed(() => window.location.origin);

  // A single key needs no default marker: there is no other key to tell it from.
  const keysLine = computed(() => {
    const all = meta.value?.keys?.length ? meta.value.keys : [meta.value?.key].filter(Boolean);
    return listed(
      all.map((k) => (all.length > 1 && k === meta.value?.key ? `${k} (default)` : k)),
      'key',
    );
  });

  // A handle that came from git or the machine login and is not on the team says so.
  const identityLine = computed(() => {
    const me = meta.value?.me;
    if (!me || !SOURCE_TEXT[me.source]) return '';
    const onTeam = meta.value.team?.some((member) => member.handle === me.handle);
    return `${me.handle}, ${SOURCE_TEXT[me.source]}${onTeam || me.source === 'team' ? '' : ', not on the team'}`;
  });

  // The same key closes it again; over another dialog it does nothing.
  const toggle = () => {
    if (isOpen.value) close();
    else if (!active.value) open();
  };

  return { isOpen, address, keysLine, identityLine, asked, open, close, toggle };
};
