import { describe, expect, it } from 'vitest';
import Sheet from '@/components/containers/Sheet.vue';
import Badge from '@/components/feedback/Badge.vue';
import Banner from '@/components/feedback/Banner.vue';
import Button from '@/components/controls/Button.vue';
import ControlField from '@/components/controls/ControlField.vue';
import SearchInput from '@/components/controls/SearchInput.vue';
import TextArea from '@/components/controls/TextArea.vue';
import FieldChip from '@/components/ticket/FieldChip.vue';
import InfoNote from '@/components/feedback/InfoNote.vue';
import ProgressBar from '@/components/feedback/ProgressBar.vue';
import Toolbar from '@/components/containers/Toolbar.vue';

// Fails when a component narrows or extends the shared `type` or `variant` set, or reuses either name for something else.
// Add each component that takes both props as one more entry.
const components = { Badge, Banner, Button, ControlField, FieldChip, InfoNote, SearchInput, Sheet, TextArea, Toolbar };

// Components with one look take only `type`, so the set is checked for `type` alone.
const typeOnlyComponents = { ProgressBar };

const types = ['default', 'primary', 'info', 'success', 'warning', 'error'];
const variants = ['solid', 'soft', 'outline', 'ghost', 'plain'];
// Values a component has been tempted to add.
const probes = [
  'link',
  'overlay',
  'depressed',
  'dashed',
  'flat',
  'tonal',
  'text',
  'outlined',
  'secondary',
  'danger',
  'neutral',
];

// The values from the probes and the set that the validator accepts.
const accepted = (validator, values) => values.filter((value) => validator(value));

describe.each(Object.entries(components))('%s takes the shared type and variant set', (name, component) => {
  it('accepts exactly the six types', () => {
    const { validator, default: fallback } = component.props.type;
    expect(accepted(validator, [...types, ...probes])).toEqual(types);
    expect(types).toContain(fallback);
  });

  it('accepts exactly the five variants', () => {
    const { validator, default: fallback } = component.props.variant;
    expect(accepted(validator, [...variants, ...probes])).toEqual(variants);
    expect(variants).toContain(fallback);
  });
});

describe.each(Object.entries(typeOnlyComponents))('%s takes the shared type set', (name, component) => {
  it('accepts exactly the six types', () => {
    const { validator, default: fallback } = component.props.type;
    expect(accepted(validator, [...types, ...probes])).toEqual(types);
    expect(types).toContain(fallback);
  });

  it('takes no variant', () => {
    expect(component.props.variant).toBeUndefined();
  });
});
