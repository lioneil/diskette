'use strict';
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const ic = (n, c = 's16') => `<svg class="i ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const cap = (s) => s[0].toUpperCase() + s.slice(1);

  const LANES = [
    ['backlog', 'Backlog', 'backlog'], ['todo', 'Todo', 'todo'], ['progress', 'In Progress', 'in-progress'],
    ['review', 'Review', 'review'], ['done', 'Done', 'done'],
  ].map(([id, name, dot]) => ({ id, name, dot: `var(--lane-${dot})` }));
  // code, lane, type, title, priority, assignee, points, hours since the update (or since it was done)
  const CARDS = [
    ['INK-0003', 'backlog', 'feature', 'Saved filters for the board', 'medium', '', 5, 70],
    ['INK-0007', 'backlog', 'task', 'Cache the ticket index', 'low', 'JD', 3, 5],
    ['INK-0011', 'backlog', 'feature', 'Keyboard shortcut for a new ticket', 'high', '', 3, 200],
    ['INK-0018', 'todo', 'bug', 'Toast covers the footer', 'trivial', '', 1, 3],
    ['INK-0014', 'todo', 'task', 'Split the board store by lane', 'low', 'JD', 3, 30],
    ['INK-0012', 'todo', 'bug', 'Drawer loses focus on save', 'critical', 'AK', 2, 90],
    ['INK-0016', 'todo', 'feature', 'Bulk archive from the board', 'medium', 'AK', 8, 12],
    ['INK-0022', 'progress', 'task', 'Lint rule for shared classes', 'low', 'JD', 2, 1],
    ['INK-0020', 'progress', 'bug', 'Sprint dates wrong across a year end', 'high', 'MR', 3, 8],
    ['INK-0024', 'review', 'task', 'Move the sprint tally into a composable', 'medium', 'MR', 2, 26],
    ['INK-0026', 'review', 'bug', 'Row menu stays open after a drop', 'high', 'AK', 3, 4],
    ['INK-0001', 'done', 'task', 'Document the Planning shortcuts', 'low', 'AK', 1, 240],
    ['INK-0002', 'done', 'bug', 'Archive loses the epic link', 'medium', 'AK', 2, 72],
    ['INK-0004', 'done', 'feature', 'Planning page shell', 'high', 'JD', 5, 120],
    ['INK-0005', 'done', 'task', 'Upgrade the test runner', 'low', '', 2, 1],
  ].map(([code, lane, type, title, prio, who, pts, age], rank) => ({ code, lane, type, title, prio, who, pts, age, rank }));
  const SORTS = [['manual', 'Planning order'], ['priority', 'Priority'], ['code', 'Code'], ['updated', 'Recently updated']];
  const DONE = ['resolved', 'Recently done'];
  const labelOf = (k) => [...SORTS, DONE].find(([key]) => key === k)[1];
  const PRIO = ['critical', 'high', 'medium', 'low', 'trivial'];
  const CMP = {
    manual: () => 0, priority: (a, b) => PRIO.indexOf(a.prio) - PRIO.indexOf(b.prio),
    code: (a, b) => a.code.localeCompare(b.code), updated: (a, b) => a.age - b.age, resolved: (a, b) => a.age - b.age,
  };

  let boardSort = 'manual';
  let own = { done: 'resolved' };
  const collapsed = new Set();
  const opt = { today: false, readonly: false, mark: 'a' };
  const board = $('#board'), menuEl = $('#menu'), subEl = $('#submenu'), scrim = $('#scrim'), toastEl = $('#toast');
  const laneBy = (id) => LANES.find((l) => l.id === id);
  const ownOf = (id) => (opt.today ? undefined : own[id]);
  const sortOf = (id) => ownOf(id) || boardSort;
  const cardsOf = (id) => CARDS.filter((c) => c.lane === id).sort((a, b) => CMP[sortOf(id)](a, b) || a.rank - b.rank);
  const isPhone = () => document.body.classList.contains('phone') || innerWidth <= 760;
  const say = (t) => { $('#said').textContent = t; };
  let toastTimer;
  const toast = (t) => { toastEl.innerHTML = `<span class="toast-icon">${ic('info')}</span><span class="toast-text">${t}</span>`; toastEl.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2500); };
  const ago = (h) => (h < 24 ? `${h} h ago` : `${Math.round(h / 24)} d ago`);

  const cardHtml = (t) => `<li><a class="kanban-card" href="#${t.code}" data-card="${t.code}"><div class="kanban-card-stack">
    <div class="kanban-card-top"><span class="kanban-card-id"><span class="t-${t.type}">${ic('t-' + t.type)}</span>${t.code}</span><span class="badge badge-soft">${t.pts}</span></div>
    <p class="kanban-card-title">${t.title}</p>
    <div class="kanban-card-meta"><span class="kanban-card-stats"><span class="kanban-card-priority tone-${t.prio}">${ic('p-' + t.prio, 's14')}${cap(t.prio)}</span><span class="kanban-card-when">${t.lane === 'done' ? 'done' : 'updated'} ${ago(t.age)}</span></span>${t.who ? `<span class="avatar">${t.who}</span>` : ''}</div>
    </div></a></li>`;
  const laneHtml = (l) => {
    const shut = collapsed.has(l.id), cards = cardsOf(l.id), o = ownOf(l.id);
    const label = o && `Sorted by ${labelOf(o)}`;
    const icon = o && opt.mark === 'a' ? `<button type="button" class="btn btn-icon lane-sort" data-sort="${l.id}" aria-haspopup="menu" aria-expanded="false" aria-label="${label}" title="${label}">${ic('arrow-up-down')}</button>` : '';
    const line = o && opt.mark === 'b' ? `<button type="button" class="lane-line" data-sort="${l.id}" aria-haspopup="menu" aria-expanded="false">${ic('arrow-up-down', 's14')}${label}</button>` : '';
    const more = opt.today ? '' : `<button type="button" class="btn btn-icon lane-more" data-more="${l.id}" aria-haspopup="menu" aria-expanded="false" aria-label="Lane actions for ${l.name}" title="Lane actions">${ic('ellipsis')}</button>`;
    return `<section class="lane${shut ? ' is-collapsed' : ''}" data-lane="${l.id}" aria-label="${l.name}">
      <header class="lane-head"><span class="dot" style="background:${l.dot}"></span><h4 class="lane-title">${l.name}</h4><span class="lane-count">${cards.length}</span>${icon}
      <button type="button" class="btn btn-icon lane-toggle" data-fold="${l.id}" aria-expanded="${!shut}" aria-label="${shut ? 'Expand' : 'Collapse'} ${l.name}">${ic('chevrons-left-right')}</button>${more}</header>${line}
      <ul class="lane-cards">${cards.map(cardHtml).join('')}</ul>
      <footer class="lane-foot"><button type="button" class="btn btn-small" data-new="${l.id}">${ic('plus')} New ticket</button></footer></section>`;
  };
  const render = (focus) => {
    const left = board.scrollLeft;
    board.innerHTML = LANES.map(laneHtml).join('');
    board.scrollLeft = left;
    $('#tools').innerHTML = `<button type="button" class="btn btn-small" data-board-sort aria-haspopup="menu" aria-expanded="false" aria-label="Sort by ${labelOf(boardSort)}">${ic('arrow-up-down')}${isPhone() ? '' : labelOf(boardSort)}${ic('chevron-down', 's14')}</button>`;
    if (focus) ($(focus) || board.querySelector('button'))?.focus({ preventScroll: true });
  };

  /* Menus */
  let menu = null;
  const sortRows = (id) => [
    { key: 'sort:board', label: 'Same as the board', checked: !own[id] }, { separator: true },
    ...[...SORTS, ...(id === 'done' ? [DONE] : [])].map(([k, label]) => ({ key: `sort:${k}`, label, checked: own[id] === k })),
  ];
  const isAlone = (id) => !collapsed.has(id) && LANES.every((l) => l.id === id || collapsed.has(l.id));
  const laneRows = (id) => [
    isAlone(id) ? { key: 'all', label: 'Show every lane', icon: 'unfold-horizontal' } : { key: 'others', label: 'Collapse other lanes', icon: 'fold-horizontal' },
    { key: 'fold', label: collapsed.has(id) ? 'Expand lane' : 'Collapse lane', icon: 'chevrons-left-right' },
    { key: 'sub', label: 'Sort by', icon: 'arrow-up-down', submenu: sortRows(id) },
    ...(opt.readonly ? [] : [{ separator: true }, { key: 'new', label: 'New ticket', icon: 'plus' }]),
  ];
  const rowHtml = (r, i, lead) => (r.separator ? '<hr class="drop-menu-separator" />' : `<button type="button" class="drop-menu-item" role="${r.checked === undefined ? 'menuitem' : 'menuitemradio'}" ${r.checked === undefined ? '' : `aria-checked="${r.checked}"`} ${r.submenu ? 'aria-haspopup="menu" aria-expanded="false"' : ''} data-i="${i}" tabindex="-1"><span class="drop-menu-row">${lead ? `<span class="drop-menu-lead">${r.icon ? ic(r.icon) : ''}</span>` : ''}<span class="drop-menu-label">${r.label}</span>${r.submenu ? ic('chevron-right', 's14') : ''}${r.checked === undefined ? '' : `<span class="drop-menu-tick">${r.checked ? ic('check', '') : ''}</span>`}</span></button>`);
  const fill = (el, rows, name) => { el.rows = rows; el.innerHTML = rows.map((r, i) => rowHtml(r, i, rows.some((x) => x.icon))).join(''); el.setAttribute('aria-label', name); el.hidden = false; };
  const place = (el, x, y, alt) => {
    el.classList.toggle('is-sheet', isPhone());
    if (isPhone()) { el.style.left = el.style.top = ''; const r = $('#frame').getBoundingClientRect(); document.body.style.setProperty('--fx-left', `${r.left}px`); document.body.style.setProperty('--fx-width', `${r.width}px`); return; }
    const w = el.offsetWidth, h = el.offsetHeight;
    el.style.left = `${Math.max(8, x + w > innerWidth - 8 ? (alt ?? innerWidth - 8) - w : x)}px`;
    el.style.top = `${Math.max(8, Math.min(y, innerHeight - h - 8))}px`;
  };
  const focusRow = (el) => ($('[aria-checked="true"]', el) || $('.drop-menu-item', el))?.focus({ preventScroll: true });
  const openMenu = (rows, name, opener, onPick, at) => {
    closeMenu(false);
    menu = { opener, onPick, rows, name };
    fill(menuEl, rows, name);
    const r = opener.getBoundingClientRect();
    if (at) place(menuEl, at.x, at.y); else place(menuEl, r.left, r.bottom + 4, r.right);
    scrim.hidden = !isPhone();
    opener.setAttribute('aria-expanded', 'true');
    focusRow(menuEl);
  };
  const openSub = (i, focus = true) => {
    const row = menuEl.rows[i];
    if (isPhone()) { fill(menuEl, [{ key: 'back', label: row.label, icon: 'chevron-left' }, { separator: true }, ...row.submenu], row.label); focusRow(menuEl); return; }
    const el = $(`[data-i="${i}"]`, menuEl);
    if (subEl.hidden) { fill(subEl, row.submenu, row.label); const r = el.getBoundingClientRect(); place(subEl, r.right + 4, r.top - 5, r.left - 4); el.setAttribute('aria-expanded', 'true'); }
    if (focus) focusRow(subEl);
  };
  const closeSub = (focus) => { if (subEl.hidden) return; subEl.hidden = true; const p = $('[aria-haspopup]', menuEl); p?.setAttribute('aria-expanded', 'false'); if (focus) p?.focus(); };
  function closeMenu(focus = true) { if (!menu) return; const { opener } = menu; closeSub(); menuEl.hidden = true; scrim.hidden = true; opener.setAttribute('aria-expanded', 'false'); menu = null; if (focus && opener.isConnected) opener.focus({ preventScroll: true }); }
  const pick = (el, i) => {
    const row = el.rows[i];
    if (row.submenu) return openSub(i);
    if (row.key === 'back') { fill(menuEl, menu.rows, menu.name); return $('[aria-haspopup]', menuEl).focus(); }
    const { onPick } = menu;
    closeMenu();
    onPick(row.key);
  };
  for (const el of [menuEl, subEl]) {
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) pick(el, +b.dataset.i); });
    el.addEventListener('mouseover', (e) => { const b = e.target.closest('[data-i]'); if (!b || el !== menuEl || isPhone()) return; if (menuEl.rows[+b.dataset.i].submenu) openSub(+b.dataset.i, false); else closeSub(); });
    el.addEventListener('keydown', (e) => {
      const list = $$('.drop-menu-item', el), at = list.indexOf(document.activeElement), n = list.length;
      const go = { ArrowDown: (at + 1) % n, ArrowUp: (at - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
      if (go !== undefined) list[go].focus();
      else if (e.key === 'ArrowRight' && document.activeElement.hasAttribute('aria-haspopup')) openSub(+document.activeElement.dataset.i);
      else if (e.key === 'ArrowLeft' && el === subEl) closeSub(true);
      else if (e.key === 'Escape' || e.key === 'Tab') closeMenu();
      else return;
      e.preventDefault();
    });
  }
  document.addEventListener('pointerdown', (e) => { if (menu && !e.target.closest('.drop-menu') && !menu.opener.contains(e.target)) closeMenu(false); });

  const pickLane = (id, from) => (key) => {
    const { name } = laneBy(id);
    if (key.startsWith('sort:')) {
      const k = key.slice(5);
      if (k === 'board') delete own[id]; else own[id] = k;
      render(from === 'sort' && own[id] ? `[data-sort="${id}"]` : `[data-more="${id}"]`);
      say(k === 'board' ? `${name} follows the board's sort` : `${name} sorted by ${labelOf(k)}`);
    } else if (key === 'new') toast(`Opens New ticket in ${name}`);
    else {
      if (key === 'all') { collapsed.clear(); say('Showing every lane'); }
      if (key === 'others') { LANES.forEach((l) => (l.id === id ? collapsed.delete(l.id) : collapsed.add(l.id))); say(`Showing only ${name}`); }
      if (key === 'fold') { if (collapsed.has(id)) collapsed.delete(id); else collapsed.add(id); }
      render(collapsed.has(id) ? `[data-fold="${id}"]` : `[data-more="${id}"]`);
      if (key === 'others') $(`[data-lane="${id}"]`).scrollIntoView({ inline: 'start', block: 'nearest' });
    }
  };
  const openLane = (id, opener, at) => openMenu(laneRows(id), `Lane actions for ${laneBy(id).name}`, opener, pickLane(id), at);
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button, a');
    if (!b || b.closest('.drop-menu, .mock-panel')) return;
    if (b.dataset.card) { e.preventDefault(); return; }
    if (menu?.opener === b) return closeMenu();
    if (b.dataset.more) openLane(b.dataset.more, b);
    else if (b.dataset.sort) openMenu(sortRows(b.dataset.sort), `Sort ${laneBy(b.dataset.sort).name} by`, b, pickLane(b.dataset.sort, 'sort'));
    else if (b.dataset.fold) pickLane(b.dataset.fold)('fold');
    else if (b.dataset.new) toast(`Opens New ticket in ${laneBy(b.dataset.new).name}`);
    else if ('boardSort' in b.dataset) openMenu(SORTS.map(([k, label]) => ({ key: k, label, checked: boardSort === k })), 'Sort by', b, (k) => { boardSort = k; render('[data-board-sort]'); });
  });
  board.addEventListener('contextmenu', (e) => {
    const lane = e.target.closest('.lane');
    if (opt.today || !lane || e.target.closest('.kanban-card')) return;
    e.preventDefault();
    const id = lane.dataset.lane;
    openLane(id, $(collapsed.has(id) ? '[data-fold]' : '[data-more]', lane), e.button === 2 ? { x: e.clientX, y: e.clientY } : null);
  });

  /* Review controls */
  $('#panelBody').addEventListener('change', (e) => {
    const { name, value, checked } = e.target;
    closeMenu(false);
    if (name === 'theme') document.documentElement.dataset.theme = value;
    if (name === 'width') document.body.classList.toggle('phone', value === '390');
    if (name === 'today') opt.today = checked;
    if (name === 'mark') opt.mark = value;
    if (name === 'readonly') { opt.readonly = checked; document.body.classList.toggle('readonly', checked); }
    render();
  });
  $('#panelToggle').addEventListener('click', (e) => { const b = e.currentTarget, open = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', open); $('#panelBody').hidden = !open; });
  $('#reset').addEventListener('click', () => { boardSort = 'manual'; own = { done: 'resolved' }; collapsed.clear(); render(); });
  $('#copyChoices').addEventListener('click', async (e) => {
    const b = e.currentTarget;
    const text = `A lane with its own sort shows: ${opt.mark === 'a' ? "(a) an icon in the head, named by its tooltip" : "(b) a line under the head with the sort's name"}`;
    try { await navigator.clipboard.writeText(text); } catch { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
    b.textContent = 'Copied';
    setTimeout(() => { b.textContent = 'Copy choices'; }, 1500);
  });
  if (innerWidth <= 760) $('#panelToggle').click();
  render();
})();
