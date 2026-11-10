// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

// Fails when a component narrows or extends the shared `color` or `variant` set, or reuses either name for something else.
// Every component is found by glob, so one that declares `color` or `variant` is checked without being listed by hand.
const modules = import.meta.glob('@/components/**/*.vue', { eager: true });
const components = Object.entries(modules).map(([path, module]) => [
  path.split('/').pop().replace('.vue', ''),
  module.default,
]);
const colored = components.filter(([, component]) => component.props?.color);
const varied = components.filter(([, component]) => component.props?.variant);

// These components take only `color`: they have one look, so a `variant` prop would be a second set to keep in step.
const oneLook = ['ProgressBar'];

const colors = ['default', 'primary', 'info', 'success', 'warning', 'error'];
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

it('declares a native type prop only on Button, ControlSelection and TextField', () => {
  const typed = components.filter(([, component]) => component.props?.type).map(([name]) => name);
  expect(typed.sort()).toEqual(['Button', 'ControlSelection', 'TextField']);
});

it('finds the components', () => {
  expect(colored.map(([name]) => name)).toContain('Button');
  expect(varied.map(([name]) => name)).toContain('Button');
});

describe.each(oneLook)('%s has one look', (name) => {
  it('takes a color and declares no variant', () => {
    expect(colored.map(([coloredName]) => coloredName)).toContain(name);
    expect(varied.map(([variedName]) => variedName)).not.toContain(name);
  });
});

describe.each(colored)('%s takes the shared color set', (name, component) => {
  it('accepts exactly the six colors', () => {
    const { validator, default: fallback } = component.props.color;
    expect(accepted(validator, [...colors, ...probes])).toEqual(colors);
    expect(colors).toContain(fallback);
  });
});

describe.each(varied)('%s takes the shared variant set', (name, component) => {
  it('accepts exactly the five variants', () => {
    const { validator, default: fallback } = component.props.variant;
    expect(accepted(validator, [...variants, ...probes])).toEqual(variants);
    expect(variants).toContain(fallback);
  });
});
