import { computed } from 'vue';
import { useMeta } from '@/composables/useMeta.js';

/**
 * Provides the name, kind and initials an avatar shows for a team member.
 *
 * @param {() => string} handle - Returns the member's handle.
 * @returns {{
 *   name: import('vue').ComputedRef<string>,
 *   agent: import('vue').ComputedRef<boolean>,
 *   initials: import('vue').ComputedRef<string>,
 * }} The member's name (the handle when the team has no such member), whether the member is an agent, and the
 *   member's initials in capitals.
 */
export const useAvatar = (handle) => {
  const { meta } = useMeta();

  const person = computed(() => meta.value?.team.find((m) => m.handle === handle()));
  const name = computed(() => person.value?.name || handle());
  const agent = computed(() => person.value?.kind === 'agent');
  const initials = computed(() => {
    const words = name.value.split(/\s+/).filter(Boolean);
    const letters = words.length > 1 ? words[0][0] + words[1][0] : handle().slice(0, 2);
    return letters.toUpperCase();
  });

  return { name, agent, initials };
};
