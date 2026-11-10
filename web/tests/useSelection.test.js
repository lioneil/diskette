import { describe, expect, it } from 'vitest';
import { ref } from 'vue';
import { useSelection } from '@/composables/useSelection.js';

describe('useSelection', () => {
  describe('radio', () => {
    it('is checked when the model is its value', () => {
      const model = ref('a');
      const { isChecked } = useSelection({ model, type: 'radio', value: 'a' });
      expect(isChecked.value).toBe(true);
      expect(useSelection({ model, type: 'radio', value: 'b' }).isChecked.value).toBe(false);
    });

    it('sets the model to its value when selected', () => {
      const model = ref('a');
      const { select } = useSelection({ model, type: 'radio', value: 'b' });
      select(true);
      expect(model.value).toBe('b');
    });
  });

  describe('checkbox in a group', () => {
    it('is checked when the model array includes its value', () => {
      const model = ref(['a']);
      expect(useSelection({ model, type: 'checkbox', value: 'a' }).isChecked.value).toBe(true);
      expect(useSelection({ model, type: 'checkbox', value: 'b' }).isChecked.value).toBe(false);
    });

    it('adds its value to the model array when checked', () => {
      const model = ref(['a']);
      useSelection({ model, type: 'checkbox', value: 'b' }).select(true);
      expect(model.value).toEqual(['a', 'b']);
    });

    it('removes its value from the model array when unchecked', () => {
      const model = ref(['a', 'b']);
      useSelection({ model, type: 'checkbox', value: 'a' }).select(false);
      expect(model.value).toEqual(['b']);
    });
  });

  describe('single checkbox', () => {
    it('is checked when the model is the true value', () => {
      const model = ref('on');
      const { isChecked } = useSelection({ model, type: 'checkbox', trueValue: 'on', falseValue: 'off' });
      expect(isChecked.value).toBe(true);
    });

    it('writes the true value or the false value', () => {
      const model = ref('off');
      const { select } = useSelection({ model, type: 'checkbox', trueValue: 'on', falseValue: 'off' });
      select(true);
      expect(model.value).toBe('on');
      select(false);
      expect(model.value).toBe('off');
    });
  });
});
