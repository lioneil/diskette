import { inject, provide } from 'vue';

const key = Symbol('radio-group');

/**
 * Shares a radio group's model and name with its options. Given a group, it provides that group to the options below it; called with none, it returns the group the enclosing `RadioGroup` provided.
 *
 * @param {{ model: import('vue').Ref<string>, name: string }} [group] - The model and name to provide.
 * @returns {{ model: import('vue').Ref<string>, name: string }} The model and name of the group.
 */
export const useRadioGroup = (group) => {
  if (group) {
    provide(key, group);

    return group;
  }

  return /** @type {{ model: import('vue').Ref<string>, name: string }} */ (inject(key));
};
