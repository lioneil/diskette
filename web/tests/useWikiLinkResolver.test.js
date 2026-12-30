// @vitest-environment happy-dom
import { Marked } from 'marked';
import { describe, expect, it } from 'vitest';
import { useWikiLinkResolver } from '@/composables/useWikiLinkResolver.js';
import { useWikiLinkSyntax } from '@/composables/useWikiLinkSyntax.js';
// The cases the command line and the server are tested with too, so the two sides give the same answers.
import cases from '../../internal/wikilink/testdata/cases.json';

const { markedWikiLinks, parse } = useWikiLinkSyntax();
const { resolve } = useWikiLinkResolver();
const markdown = new Marked({ gfm: true, async: false }, markedWikiLinks);

// The text between the brackets of each link the board would draw.
const linksIn = (text) => {
  const host = document.createElement('div');
  host.innerHTML = /** @type {string} */ (markdown.parse(text));
  return [...host.querySelectorAll('[data-wiki-link]')]
    .filter((span) => !span.closest('a, code, pre'))
    .map((span) => span.getAttribute('data-wiki-link').replaceAll('\\|', '|'));
};

describe('double-bracket links', () => {
  it.each(cases.find)('finds the links of $text', ({ text, links }) => {
    expect(linksIn(text)).toEqual(links);
  });

  it('keeps brackets as text in a link that leads nowhere and in an image description', () => {
    const host = document.createElement('div');
    host.innerHTML = /** @type {string} */ (markdown.parse('[see [[one]]](gone.md) ![alt [[two]]](x.png) [[three]]'));
    expect([...host.querySelectorAll('[data-wiki-link]')].map((span) => span.textContent)).toEqual(['[[three]]']);
    expect(host.querySelector('img').getAttribute('alt')).toBe('alt [[two]]');
  });

  it.each(cases.resolve)('resolves $inner from "$from"', ({ inner, from, pages, tickets, keys, want }) => {
    const { name, anchor, label } = parse(inner);
    const found = resolve(name, from, pages, keys, (code) => tickets.includes(code));
    expect({ ...found, anchor, label }).toEqual(want);
  });
});
