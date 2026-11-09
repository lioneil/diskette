// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

// Fails when a component narrows or extends the shared `type` or `variant` set, or reuses either name for something else.
// Every component is found by glob, so one that declares `type` or `variant` is checked without being listed by hand.
const modules = import.meta.glob('@/components/**/*.vue', { eager: true });
const components = Object.entries(modules).map(([path, module]) => [
  path.split('/').pop().replace('.vue', ''),
  module.default,
]);
const typed = components.filter(([, component]) => component.props?.type);
const varied = components.filter(([, component]) => component.props?.variant);

// These components take only `type`: they have one look, so a `variant` prop would be a second set to keep in step.
const oneLook = ['ProgressBar'];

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

it('finds the components', () => {
  expect(typed.map(([name]) => name)).toContain('Button');
  expect(varied.map(([name]) => name)).toContain('Button');
});

describe.each(oneLook)('%s has one look', (name) => {
  it('takes a type and declares no variant', () => {
    expect(typed.map(([typedName]) => typedName)).toContain(name);
    expect(varied.map(([variedName]) => variedName)).not.toContain(name);
  });
});

describe.each(typed)('%s takes the shared type set', (name, component) => {
  it('accepts exactly the six types', () => {
    const { validator, default: fallback } = component.props.type;
    expect(accepted(validator, [...types, ...probes])).toEqual(types);
    expect(types).toContain(fallback);
  });
});

describe.each(varied)('%s takes the shared variant set', (name, component) => {
  it('accepts exactly the five variants', () => {
    const { validator, default: fallback } = component.props.variant;
    expect(accepted(validator, [...variants, ...probes])).toEqual(variants);
    expect(variants).toContain(fallback);
  });
});
