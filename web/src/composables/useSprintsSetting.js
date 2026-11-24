import { computed } from 'vue';
import { updateSettings } from '@/api/settings.js';
import { useMeta } from '@/composables/useMeta.js';
import { useToast } from '@/composables/useToast.js';

// Whether the project uses sprints is the project's setting, saved by the server in config.yml. A toggle changes the
// meta at once, so this board follows before the server answers. Saves run one after another, so quick toggles reach
// the server in the order they were made. The value the server last saved is kept here: when the last waiting save has
// been answered the meta is set to it, so a refused save, or a meta read during a save, cannot leave the switch out of
// step with the server.
const { meta } = useMeta();
const isUsingSprints = computed(() => meta.value?.sprints !== false);
let queue = Promise.resolve();
let waiting = 0;
let savedIsOn = true;

/**
 * Shares whether the project uses sprints, and changes it.
 *
 * @returns {{
 *   isUsingSprints: import('vue').ComputedRef<boolean>,
 *   setUsingSprints: (isOn: boolean, message?: string) => Promise<void>,
 * }} Whether sprints are on (true until the meta loads), and a function that turns them on or off. It changes the meta
 *   at once, saves after any save still running, toasts the result (the given message after a successful save), and ends with the meta on the value the server
 *   last saved. It sends nothing before the meta loads or when the value is the current one.
 */
export const useSprintsSetting = () => {
  const { toast } = useToast();

  // Saves isOn once the save before it has been answered, and toasts the message or the answer, or the refusal.
  const save = async (isOn, previous, message) => {
    await previous;
    try {
      const saved = await updateSettings({ sprints: isOn });
      savedIsOn = saved.sprints;
      toast(message ?? (savedIsOn ? 'Sprints turned on' : 'Sprints turned off'));
    } catch (e) {
      toast(e.message, 'warning');
    } finally {
      waiting -= 1;
      if (waiting === 0 && meta.value) meta.value.sprints = savedIsOn;
    }
  };

  /**
   * Turns sprints on or off for the project, saving the choice after any save still waiting.
   *
   * @param {boolean} isOn - Whether the project uses sprints.
   * @param {string} [message] - What to toast after a successful save, in place of the default wording.
   * @returns {Promise<void>} Resolves once this save has been answered.
   */
  const setUsingSprints = (isOn, message) => {
    if (!meta.value || isOn === isUsingSprints.value) return queue;
    if (waiting === 0) savedIsOn = isUsingSprints.value;
    meta.value.sprints = isOn;
    waiting += 1;
    queue = save(isOn, queue, message);
    return queue;
  };

  return { isUsingSprints, setUsingSprints };
};
