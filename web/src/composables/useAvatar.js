import { computed } from 'vue';
import { useMeta } from '@/composables/useMeta.js';

// The name, kind and initials an avatar shows for a team member. handle returns the member's handle.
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
