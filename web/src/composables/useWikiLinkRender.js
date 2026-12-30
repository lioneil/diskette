import { computed, effectScope, shallowRef, watch } from 'vue';
import { listTickets } from '@/api/tickets.js';
import { useDebounce } from '@/composables/useDebounce.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useMeta } from '@/composables/useMeta.js';
import { useWikiLinkResolver } from '@/composables/useWikiLinkResolver.js';
import { useWikiLinkSyntax } from '@/composables/useWikiLinkSyntax.js';
import { useWikiNewPageLoad } from '@/composables/useWikiNewPageLoad.js';
import { useWikiPageName } from '@/composables/useWikiPageName.js';
import { useWikiPages } from '@/composables/useWikiPages.js';

// A name that can be a ticket's code, which the list of tickets has to answer.
const CODE_SHAPED = /^[A-Za-z][A-Za-z0-9]*-\d+$/;

const { parse } = useWikiLinkSyntax();
const { resolve } = useWikiLinkResolver();
const { folderOf } = useWikiPageName();
const { meta, canWrite } = useMeta();

/** @type {import('vue').ShallowRef<Map<string, string> | null>} Every ticket's title by its code, hidden columns too. */
const tickets = shallowRef(null);
let latest = 0;
/** @type {Promise<void> | null} */
let pendingTickets = null;
/** @type {Promise<void> | null} */
let pendingPages = null;

// Only the latest request writes. A failed one keeps the list there was, and the next drawing asks again.
const loadTickets = async () => {
  const mine = ++latest;
  try {
    const list = await listTickets(undefined, true);
    if (mine === latest) tickets.value = new Map(list.map((ticket) => [ticket.code, ticket.title]));
  } catch {
    // The links that need the list stay as their source.
  }
};

/** @type {import('vue').EffectScope | undefined} */
let scope;
let isTicketsWanted = false;

/** Reloads the tickets when one changes on disk, and after a gap in the live events. */
const wire = () => {
  const { lastEvent, reloaded } = useLiveUpdates();
  const later = useDebounce(loadTickets, 150);
  watch(lastEvent, () => {
    if (isTicketsWanted) later();
  });
  watch(reloaded, () => {
    if (isTicketsWanted) loadTickets();
  });
};

const wantTickets = () => {
  isTicketsWanted = true;
  pendingTickets ??= loadTickets().finally(() => {
    pendingTickets = null;
  });
};

const isListed = (state) => state === 'ready' || state === 'empty';

// What the drawn links are made of, as one text, so a list that loads again with the same content changes nothing.
const signature = computed(() => {
  const { pages, state } = useWikiPages();
  return JSON.stringify([
    isListed(state.value) && pages.value.map((page) => page.path),
    meta.value?.keys,
    canWrite.value,
    tickets.value && [...tickets.value],
  ]);
});

// Puts a link in the place of each span that holds one, once what it needs has loaded. Until then the span keeps the
// link's source. links makes the three kinds of link that lead somewhere.
const draw = (frag, from, links) => {
  const { pages, state, load, routeFor } = useWikiPages();
  const spans = [];
  for (const span of frag.querySelectorAll('[data-wiki-link]')) {
    // Raw HTML can put a link where its brackets are only text.
    if (span.closest('a, code, pre')) span.replaceWith(...span.childNodes);
    else spans.push(span);
  }
  if (!spans.length) return;
  if (!isListed(state.value)) {
    pendingPages ??= load().finally(() => {
      pendingPages = null;
    });
    return;
  }
  if (!meta.value) return;
  const page = /^docs\/wiki\/(.+)\.md$/.exec(from)?.[1] ?? '';
  const paths = pages.value.map((p) => p.path);
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }

  for (const span of spans) {
    const { name, heading, anchor, label } = parse(span.dataset.wikiLink);
    if (CODE_SHAPED.test(name) && !tickets.value) {
      wantTickets();
      continue;
    }
    const found = resolve(name, page, paths, meta.value.keys, (code) => tickets.value?.has(code) ?? false);
    const a = document.createElement('a');
    a.textContent = label || name || heading;
    if (found.kind === 'page') {
      links.page(a, found.page, anchor);
    } else if (found.kind === 'ticket') {
      a.textContent = label || `${found.ticket} ${tickets.value.get(found.ticket)}`;
      links.ticket(a, found.ticket);
    } else if (found.kind === 'heading') {
      links.heading(a, anchor);
    } else {
      a.className = 'markdown-wiki-link-missing';
      if (found.kind === 'missing-ticket') {
        a.href = `/board/${name.toUpperCase()}`;
        a.title = 'Ticket not found';
        a.dataset.wikiInert = '';
      } else {
        const target = folderOf(page) + name;
        a.href = routeFor(target);
        if (canWrite.value) {
          a.title = 'Page not found, click to create it';
          a.setAttribute('aria-description', 'Page not found, activate to create it');
          a.dataset.wikiNew = target;
        } else {
          a.title = 'Page not found';
          a.dataset.wikiInert = '';
        }
      }
    }
    span.replaceWith(a);
  }
};

const { request } = useWikiNewPageLoad();

/**
 * Draws the double-bracket links of rendered Markdown, with the wiki's pages and every ticket's title. It loads on first
 * use.
 *
 * @returns {{
 *   signature: import('vue').ComputedRef<string>,
 *   draw: (frag: globalThis.DocumentFragment, from: string, links: {
 *     page: (a: globalThis.HTMLAnchorElement, path: string, anchor: string) => void,
 *     ticket: (a: globalThis.HTMLAnchorElement, code: string) => void,
 *     heading: (a: globalThis.HTMLAnchorElement, anchor: string) => void,
 *   }) => void,
 *   create: (name: string) => void,
 * }} A text that changes when a drawn link can change, the function that turns the marked links of a fragment into
 *   links (`from` is the path of the file the text came from, and `links` points each found link at its target), and the
 *   function that opens the New page dialog with a name.
 */
export const useWikiLinkRender = () => ({ signature, draw, create: request });
