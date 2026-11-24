import { computed } from 'vue';
import { updateSettings } from '@/api/settings.js';
import { useMeta } from '@/composables/useMeta.js';
import { useToast } from '@/composables/useToast.js';

// Whether the project uses sprints is the project's setting, saved by the server in config.yml. A toggle changes the
// meta at once, so this board follows before the server answers, and puts it back when the server refuses.
// Saves run one after another, so two quick toggles reach the server in the order they were made.
let queue = Promise.resolve();

/**
 * Shares whether the project uses sprints, and changes it.
 *
 * @returns {{
 *   isUsingSprints: import('vue').ComputedRef<boolean>,
 *   setUsingSprints: (value: boolean) => Promise<void>,
 * }} Whether sprints are on (true until the meta loads), and a function that turns them on or off. It changes the meta
 *   at once, saves after any save still running, toasts the result, and puts the meta back with the server's message
 *   when the save is refused. It sends nothing before the meta loads or when the value is the current one.
 */
export const useSprintsSetting = () => {
  const { meta } = useMeta();
  const { toast } = useToast();

  const isUsingSprints = computed(() => meta.value?.sprints !== false);

  const setUsingSprints = (value) => {
    if (!meta.value || value === isUsingSprints.value) return queue;
    const before = isUsingSprints.value;
    meta.value.sprints = value;
    queue = queue.then(async () => {
      try {
        await updateSettings({ sprints: value });
        toast(value ? 'Sprints turned on' : 'Sprints turned off');
      } catch (e) {
        if (meta.value) meta.value.sprints = before;
        toast(e.message, 'warning');
      }
    });
    return queue;
  };

  return { isUsingSprints, setUsingSprints };
};
