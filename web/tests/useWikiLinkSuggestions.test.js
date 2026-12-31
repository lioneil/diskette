import { describe, expect, it } from 'vitest';
import { useMarkdownLinks } from '@/composables/useMarkdownLinks.js';
import { useWikiLinkSuggestions } from '@/composables/useWikiLinkSuggestions.js';

const { typedAfterBrackets, keyOf, find, write } = useWikiLinkSuggestions();
const { resolveLink } = useMarkdownLinks();

const page = (path, title) => ({ path, title, updated: '', reserved: false });
const PAGES = [
  page('coding/react/components', 'Components'),
  page('coding/react/hooks', 'Hooks'),
  page('coding/vue/components', 'Components'),
  page('coding/vue/composables', 'Composables'),
  page('coding/vue/forms', 'Forms'),
  page('guide/decomposing', 'Decomposing work'),
  page('guide/pull-requests', 'Writing components'),
  page('sidebar', 'Comp sidebar'),
  page('footer', 'Comp footer'),
];
const FORMS = 'docs/wiki/coding/vue/forms.md';
const HOOKS = 'docs/wiki/coding/react/hooks.md';
const TICKET = 'docs/dev/todo/ABC-0001/ABC-0001-ticket-a.md';

const details = (items) => items.map((item) => item.detail);

describe('what opens the list', () => {
  it.each([
    ['[[', ''],
    ['a [[b c', 'b c'],
    ['![[', null],
    ['\\[[', null],
    ['[[a]]', null],
    ['[[a#', null],
    ['[[a|', null],
    ['[', null],
  ])('reads %j', (before, word) => {
    expect(typedAfterBrackets(before)).toBe(word);
  });
});

describe('matching and order', () => {
  it.each([
    [
      FORMS,
      [
        'coding/vue/components',
        'coding/vue/composables',
        'coding/react/components',
        'guide/pull-requests',
        'guide/decomposing',
      ],
    ],
    [
      HOOKS,
      [
        'coding/react/components',
        'coding/vue/components',
        'coding/vue/composables',
        'guide/pull-requests',
        'guide/decomposing',
      ],
    ],
  ])('orders the pages for comp from %s', (path, want) => {
    expect(details(find('comp', PAGES, new Map(), path))).toEqual(want);
  });

  it('orders every page but the sidebar and the footer by path when no letter is typed', () => {
    const want = PAGES.slice(0, 7).map((p) => p.path);
    expect(details(find('', PAGES, new Map(), HOOKS))).toEqual(want);
  });

  it.each(['pull requests', 'pull-requests', 'writing-comp', 'Writing Comp'])('finds a page by %j', (word) => {
    expect(details(find(word, PAGES, new Map(), FORMS))).toEqual(['guide/pull-requests']);
  });

  it('keeps the key of a text as long as the text', () => {
    expect(keyOf('\u0130 Am')).toBe('i-am');
  });

  it('lists pages, then tickets by rank and from the highest number down', () => {
    const tickets = new Map([
      ['ABC-9999', 'Old form'],
      ['ABC-0001', 'Form first'],
      ['ABC-10000', 'New form'],
    ]);
    const items = find('form', PAGES, tickets, FORMS);
    expect(details(items)).toEqual(['coding/vue/forms', 'ABC-0001', 'ABC-10000', 'ABC-9999']);
    expect(items[0]).toEqual({
      code: 'page:coding/vue/forms',
      kind: 'page',
      title: 'Forms',
      detail: 'coding/vue/forms',
    });
    expect(items[1]).toEqual({ code: 'ticket:ABC-0001', kind: 'ticket', title: 'Form first', detail: 'ABC-0001' });
    expect(details(find('abc-1', [], tickets, FORMS))).toEqual(['ABC-10000']);
  });

  it('cuts each kind to 50 after sorting', () => {
    const numbers = Array.from({ length: 60 }, (_, i) => String(i + 1).padStart(4, '0'));
    const pages = numbers.map((n) => page(`p/${n}`, `Item ${n}`)).reverse();
    const tickets = new Map(numbers.map((n) => [`ABC-${n}`, `Item ${n}`]));
    const found = details(find('item', pages, tickets, FORMS));
    expect(found).toHaveLength(100);
    expect([found[0], found[49], found[50], found[99]]).toEqual(['p/0001', 'p/0050', 'ABC-0060', 'ABC-0011']);
  });
});

describe('the text of a pick', () => {
  const pages = [
    page('guide/onboarding', 'Onboarding'),
    page('guide/start', 'Getting started'),
    page('guide/draft', 'Notes [draft]'),
    page('guide/pipes', 'A | B'),
    page('guide/ABC-0002', 'ABC-0002'),
    page('coding/react/README', 'React *guide*'),
    page('coding/vue/README', 'Vue (guide)'),
    page('how to/a(1)', 'A/B_test'),
    page('how to/b(1)[x]', 'A/B_test'),
  ];
  const tickets = new Map([['ABC-0002', 'A ticket']]);
  const pick = (detail, path, place = {}) => {
    const { title } = pages.find((p) => p.path === detail);
    const item = { code: `page:${detail}`, kind: /** @type {const} */ ('page'), title, detail };
    return write(item, pages, tickets, path, { isSource: true, before: '', after: '', ...place });
  };

  it('writes a ticket by its code', () => {
    const item = find('abc', [], tickets, FORMS)[0];
    expect(write(item, pages, tickets, FORMS, { isSource: true, before: '', after: '' })).toEqual({
      text: '[[ABC-0002]]',
    });
  });

  it.each([
    ['guide/onboarding', '[[Onboarding]]'],
    ['guide/start', '[[start|Getting started]]'],
    ['guide/draft', '[[draft]]'],
    ['guide/pipes', '[[pipes|A | B]]'],
    ['guide/ABC-0002', '[ABC-0002](../../guide/ABC-0002.md)'],
    ['coding/react/README', '[React \\*guide\\*](../react/README.md)'],
    ['coding/vue/README', '[[README|Vue (guide)]]'],
    ['how to/b(1)[x]', '[A/B\\_test](../../how%20to/b%281%29%5Bx%5D.md)'],
  ])('writes %s', (detail, text) => {
    expect(pick(detail, FORMS)).toEqual({ text });
  });

  it.each([
    ['| ', ' |', '[[start\\|Getting started]]'],
    ['text\n| ', '', '[[start\\|Getting started]]'],
    ['[[a|b]] ', ' [[c|d]]', '[[start|Getting started]]'],
    ['| a |\n', '\n| b |', '[[start|Getting started]]'],
  ])('writes the pipe of a label between %j and %j', (before, after, text) => {
    expect(pick('guide/start', FORMS, { before, after })).toEqual({ text });
  });

  it('writes every pipe of a label in a table row with a backslash', () => {
    expect(pick('guide/pipes', FORMS, { before: '| ' })).toEqual({ text: '[[pipes\\|A \\| B]]' });
  });

  it('leaves the pipe and the Markdown link to the writer of the Visual tab', () => {
    expect(pick('guide/start', FORMS, { isSource: false, before: '| ' })).toEqual({
      text: '[[start|Getting started]]',
    });
    expect(pick('coding/react/README', FORMS, { isSource: false })).toEqual({
      text: 'React *guide*',
      href: '../react/README.md',
    });
  });

  it.each([
    [FORMS, '../../how%20to/b%281%29%5Bx%5D.md'],
    [TICKET, '../../../wiki/how%20to/b%281%29%5Bx%5D.md'],
    ['docs/wiki/how to/a(1).md', 'b%281%29%5Bx%5D.md'],
    ['docs/wiki/home.md', 'how%20to/b%281%29%5Bx%5D.md'],
  ])('links from %s by an address that opens the page', (path, href) => {
    expect(pick('how to/b(1)[x]', path, { isSource: false }).href).toBe(href);
    expect(resolveLink(href, path, 'docs/dev')).toEqual({ wiki: 'how to/b(1)[x]' });
  });
});
