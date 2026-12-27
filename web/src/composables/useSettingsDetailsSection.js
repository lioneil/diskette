import { computed } from 'vue';
import { useFormat } from '@/composables/useFormat.js';
import { useMeta } from '@/composables/useMeta.js';

/** The words after the handle in the You are row, by where the identity came from, as diskette whoami prints them. */
const SOURCE_TEXT = {
  team: 'the team member matching your git user',
  git: 'from your git user',
  machine: 'from your machine login',
};

/**
 * Provides what the This board category shows: the project's details, where the board is served, the line naming the
 * project's keys and who the viewer is.
 *
 * @returns {{
 *   meta: import('vue').Ref<import('@/api/meta.js').Meta | null>,
 *   me: import('vue').ComputedRef<import('@/api/meta.js').Meta['me'] | undefined>,
 *   address: import('vue').ComputedRef<string>,
 *   keysLine: import('vue').ComputedRef<string>,
 *   identityLine: import('vue').ComputedRef<string>,
 * }} The project's details (null before they load), the viewer, where the board is served, the project's keys as a
 *   phrase (the default marked "(default)" when there are several, empty before the project loads) and the You are
 *   row's text when the identity came from the team, git or the machine login (the handle and where it came from, with
 *   ", not on the team" when the handle is not a member, empty otherwise).
 */
export const useSettingsDetailsSection = () => {
  const { meta } = useMeta();
  const { listed } = useFormat();
  const me = computed(() => meta.value?.me);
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
    if (!me.value || !SOURCE_TEXT[me.value.source]) return '';
    const { handle, source } = me.value;
    const onTeam = meta.value.team?.some((member) => member.handle === handle);
    return `${handle}, ${SOURCE_TEXT[source]}${onTeam || source === 'team' ? '' : ', not on the team'}`;
  });

  return { meta, me, address, keysLine, identityLine };
};
