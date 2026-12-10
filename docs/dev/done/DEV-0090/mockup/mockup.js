'use strict';
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const ic = (n, c = '') => `<svg class="i ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const tickets = (n) => (n === 1 ? '1 ticket' : `${n} tickets`);
  const points = (n) => (n === 1 ? '1 point' : `${n} points`);
  const PRIOS = ['critical', 'high', 'medium', 'low', 'trivial'];
  const TEAM = ['JD', 'AK', 'MR'];
  const cap = (w) => w[0].toUpperCase() + w.slice(1);
  const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

  /* Data: code, type, title, labels, column, priority, assignee, points, done */
  const ROWS = [
    ['DEV-0201', 'feature', 'Filter menus on the Planning header', ['web', 'planning'], 'In progress', 'high', 'JD', 5, 0],
    ['DEV-0208', 'bug', 'Row menu stays open after a drop', ['web'], 'To do', 'high', 'AK', 3, 0],
    ['DEV-0210', 'task', 'Move the sprint tally into a composable', ['web', 'refactor'], 'Review', 'medium', 'MR', 2, 0],
    ['DEV-0213', 'feature', 'Sprint goal editor in the drawer', ['web', 'drawer', 'a11y', 'copy'], 'In progress', 'medium', 'JD', 5, 0],
    ['DEV-0197', 'task', 'Document the Planning shortcuts', ['docs'], 'Done', 'low', 'AK', 1, 1],
    ['DEV-0199', 'bug', 'Sprint dates wrong across a year end', ['server'], 'Done', 'high', 'MR', 3, 1],
    ['DEV-0215', 'feature', 'Bulk archive from the board', ['web', 'cli'], 'To do', 'medium', 'AK', 8, 0],
    ['DEV-0216', 'task', 'Cache the ticket index', ['server'], 'To do', 'low', 'JD', 3, 0],
    ['DEV-0219', 'bug', 'Drawer loses focus on save', ['web', 'a11y'], 'To do', 'high', 'MR', 2, 0],
    ['DEV-0042', 'feature', 'Remember the sort between visits', ['web'], 'Backlog', 'medium', '', 3, 0],
    ['DEV-0044', 'bug', 'Backlog tally ignores archived tickets', ['web', 'server'], 'Backlog', 'high', 'AK', 2, 0],
    ['DEV-0047', 'task', 'Split the board store by lane', ['web', 'refactor'], 'Backlog', 'low', 'JD', 5, 0],
    ['DEV-0051', 'feature', 'Saved filters per user', ['web', 'server', 'cli'], 'Backlog', 'medium', '', 8, 0],
    ['DEV-0053', 'bug', 'Label chips overflow at 390 px', ['web'], 'Backlog', 'trivial', 'MR', 1, 0],
    ['DEV-0058', 'task', 'Lint rule for shared classes', ['tooling'], 'Backlog', 'low', 'JD', 2, 0],
    ['DEV-0061', 'feature', 'Keyboard shortcut for a new ticket', ['web', 'a11y'], 'Backlog', 'medium', '', 3, 0],
    ['DEV-0063', 'bug', 'Toast covers the footer', ['web'], 'Backlog', 'trivial', 'AK', 1, 0],
    ['DEV-0066', 'task', 'Upgrade the test runner', ['tooling'], 'Backlog', 'low', '', 2, 0],
    ['DEV-0188', 'feature', 'Planning page shell', ['web'], 'Done', 'high', 'JD', 5, 1],
    ['DEV-0190', 'bug', 'Archive loses the epic link', ['server'], 'Done', 'medium', 'AK', 2, 1],
  ];
  const T = {};
  ROWS.forEach(([code, type, title, labels, col, prio, who, pts, done]) => {
    T[code] = { code, type, title, labels, col, prio, who, pts, done: !!done };
  });
  const ORIGINAL = Object.fromEntries(Object.values(T).map((t) => [t.code, { prio: t.prio, who: t.who }]));
  const SEED = {
    s8: ['DEV-0201', 'DEV-0208', 'DEV-0210', 'DEV-0213', 'DEV-0197', 'DEV-0199'],
    s9: ['DEV-0215', 'DEV-0216', 'DEV-0219'],
    backlog: ['DEV-0042', 'DEV-0044', 'DEV-0047', 'DEV-0051', 'DEV-0053', 'DEV-0058', 'DEV-0061', 'DEV-0063', 'DEV-0066'],
    s7: ['DEV-0188', 'DEV-0190'],
  };
  const GROUPS = [
    { id: 's8', code: 'SPRINT-0008', title: 'Sprint 8', state: 'active', dates: 'Dec 7 to Dec 13' },
    { id: 's9', code: 'SPRINT-0009', title: 'Sprint 9', state: 'planned', dates: 'Dec 14 to Dec 20' },
    { id: 'backlog', code: 'Backlog', title: 'Backlog', state: 'backlog' },
    { id: 's7', code: 'SPRINT-0007', title: 'Sprint 7', state: 'closed', dates: 'Nov 30 to Dec 6' },
  ];
  const DOT = { 'In progress': 'var(--accent)', 'To do': 'var(--secondary)', Review: 'var(--warning)', Done: 'var(--success)', Backlog: 'var(--secondary)' };
  const TARGETS = GROUPS.filter((g) => g.state !== 'closed');

  /* State */
  let data = { groups: clone(SEED) };
  const sel = new Set();
  let anchor = null;
  let cur = 'DEV-0201';
  let busy = null;
  let busyTimer = null;
  let arrived = new Set();
  let refused = new Set();
  let exiting = new Set();
  let dlg = null;
  const choices = { phone: 'a', assignee: 'a', list: 'a', narrow: 'a' };
  let barWidth = 0;
  let lastBarBtn = null;
  let toastTimer = null;

  const frame = $('#frame');
  const groupsEl = $('#groups');
  const bar = $('#bar');
  const barWrap = $('#barWrap');
  const barCount = $('#barCount');
  const toastEl = $('#toast');
  const menuEl = $('#menu');
  const subEl = $('#submenu');
  const isPhone = () => frame.getBoundingClientRect().width <= 480;
  const scrimEl = $('#scrim');

  const groupOf = (code) => Object.keys(data.groups).find((id) => data.groups[id].includes(code)) || null;
  const isSel = (code) => groupOf(code) !== null && groupOf(code) !== 's7';
  const partsOf = (id) => {
    const l = data.groups[id];
    return { open: l.filter((c) => !T[c].done), done: l.filter((c) => T[c].done) };
  };
  const pageOrder = () => GROUPS.flatMap((g) => { const p = partsOf(g.id); return [...p.open, ...p.done]; });
  const selectableCodes = () => pageOrder().filter(isSel);
  const sumPts = (codes) => codes.reduce((n, c) => n + T[c].pts, 0);

  /* Rendering */
  const rowHtml = (code, g) => {
    const t = T[code];
    const canSel = g.state !== 'closed';
    const labels = t.labels.slice(0, 3).map((l) => `<span class="chip">${l}</span>`).join('')
      + (t.labels.length > 3 ? `<span class="chip" title="${t.labels.slice(3).join(', ')}">+${t.labels.length - 3}</span>` : '');
    const tab = code === cur ? 0 : -1;
    const cls = ['planning-row', t.done ? 'is-done' : '', arrived.has(code) ? 'row-arrived' : '', refused.has(code) ? 'row-refused' : ''].join(' ');
    return `<li${exiting.has(code) ? ' class="row-leaving"' : ''}><div class="${cls}" data-code="${code}">
      ${canSel ? `<input type="checkbox" class="row-check" tabindex="-1" aria-label="Select ${code}" data-check="${code}" />` : ''}
      <button type="button" class="row-button" tabindex="${tab}" data-row="${code}"><span class="row-grid${canSel ? ' handled' : ''}">
        ${canSel ? `<span class="row-handle" aria-hidden="true">${ic('grip', 's16')}</span>` : ''}
        <span class="row-glyph t-${t.type}">${ic('t-' + t.type, 's16')}</span>
        <span class="row-code">${code}</span>
        <span class="row-summary"><span class="row-title" title="${t.title}">${t.title}</span><span class="row-labels" aria-label="Labels ${t.labels.join(', ')}">${labels}</span></span>
        <span class="row-status"><span class="dot" style="background:${DOT[t.col]}"></span>${t.col}</span>
        <span class="row-priority tone-${t.prio}" title="${t.prio} priority">${ic('p-' + t.prio, 's16')}</span>
        <span class="row-assignee">${t.who ? `<span class="avatar">${t.who}</span>` : '<span class="avatar nobody">?</span>'}</span>
        ${t.pts ? `<span class="row-points"><span class="badge badge-soft" title="${points(t.pts)}">${t.pts}</span></span>` : ''}
      </span></button>
      <button type="button" class="btn btn-icon row-more" data-more="${code}" data-toggle aria-haspopup="menu" aria-expanded="false" aria-label="Actions for ${code}" tabindex="${tab}">${ic('dots', 's16')}</button>
    </div></li>`;
  };

  const groupHtml = (g) => {
    const p = partsOf(g.id);
    const all = [...p.open, ...p.done];
    const tally = `${tickets(all.length)}, ${points(sumPts(all))}`;
    let sub;
    if (g.state === 'active') sub = `<span class="badge badge-soft">${g.code}</span><span class="badge badge-primary-soft">Active</span><span>${g.dates}</span><span>${tally}</span>`;
    else if (g.state === 'planned') sub = `<span class="badge badge-soft">${g.code}</span><span class="badge badge-soft">Planned</span><span>${g.dates}</span><span>${tally}</span>`;
    else if (g.state === 'closed') sub = `<span class="badge badge-soft">${g.code}</span><span class="badge badge-soft">Closed</span><span>${g.dates}</span><span>${tally}</span>`;
    else sub = `<span>${tally}</span>`;
    const rows = all.length
      ? p.open.map((c) => rowHtml(c, g)).join('') + (p.done.length && g.state !== 'backlog' ? `<li class="done-split" aria-hidden="true">Done &middot; ${p.done.length}</li>` : '') + p.done.map((c) => rowHtml(c, g)).join('')
      : '<li class="rows-empty">No tickets. Drag tickets here.</li>';
    return `<li><article class="card${g.state === 'active' ? ' active' : ''}">
      <div class="group-header"><button class="btn btn-icon" type="button" data-chevron="${g.id}" aria-label="Collapse ${g.title}">${ic('chevron-down', 's16')}</button>
        <div class="group-titles"><h2 class="group-title">${g.title}</h2><div class="group-sub">${sub}</div></div></div>
      <ul class="rows" aria-label="${g.title} tickets">${rows}</ul></article></li>`;
  };

  function render(focus) {
    const ae = document.activeElement;
    let restore = focus || null;
    let kind = 'row';
    if (!restore && ae && groupsEl.contains(ae)) {
      restore = ae.closest('[data-code]')?.dataset.code || null;
      kind = ae.matches('[data-more]') ? 'more' : 'row';
    }
    if (!pageOrder().includes(cur)) cur = pageOrder()[0];
    groupsEl.innerHTML = GROUPS.map(groupHtml).join('');
    syncSelection();
    if (restore && pageOrder().includes(restore)) {
      $(kind === 'more' ? `[data-more="${restore}"]` : `[data-row="${restore}"]`, groupsEl)?.focus();
    }
  }

  function syncSelection() {
    for (const code of [...sel]) if (!pageOrder().includes(code)) sel.delete(code);
    $$('.planning-row[data-code]', groupsEl).forEach((r) => {
      const on = sel.has(r.dataset.code);
      r.classList.toggle('is-selected', on);
      const cb = $('.row-check', r);
      if (cb) cb.checked = on;
    });
    document.body.classList.toggle('has-selection', sel.size > 0);
    updateBar();
  }

  /* The selection bar */
  const barButtons = () => $$('[data-bar]', bar).filter((b) => b.offsetParent !== null || b === document.activeElement);
  function updateBar() {
    const n = sel.size;
    const open = n > 0 || !!busy;
    barWrap.dataset.open = String(open);
    document.body.classList.toggle('has-bar', open);
    bar.inert = !open;
    if (!open) return;
    if (busy) barCount.textContent = `${busy.verb} ${busy.done} of ${busy.total}`;
    else barCount.textContent = `${n} selected · ${points(sumPts([...sel]))}`;
    $$('[data-bar]', bar).forEach((b) => { b.disabled = !!busy || (b.dataset.bar === 'all' && n >= selectableCodes().length); });
    const enabled = barButtons().filter((b) => !b.disabled);
    if (enabled.length && !enabled.some((b) => b.tabIndex === 0)) rove(enabled[0]);
  }
  function rove(btn) { barButtons().forEach((b) => { b.tabIndex = b === btn ? 0 : -1; }); }

  bar.addEventListener('focusin', (e) => { const b = e.target.closest('[data-bar]'); if (b) rove(b); });
  bar.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const list = barButtons().filter((b) => !b.disabled);
    const i = list.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    list[(i + (e.key === 'ArrowRight' ? 1 : list.length - 1)) % list.length].focus();
  });
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-bar]');
    if (!b || b.disabled || busy) return;
    lastBarBtn = b;
    const act = b.dataset.bar;
    const codes = pageOrder().filter((c) => sel.has(c));
    if (act === 'all') { selectableCodes().forEach((c) => sel.add(c)); syncSelection(); }
    else if (act === 'clear') { sel.clear(); syncSelection(); }
    else if (act === 'top' || act === 'bottom') runEdge(codes, act);
    else if (menu && menu.opener === b) closeMenu(true);
    else {
      const br = b.getBoundingClientRect();
      const place = { mode: 'above', rect: { left: br.left, width: br.width, top: bar.getBoundingClientRect().top } };
      const n = codes.length;
      if (act === 'sprint') openMenu({ label: 'Move to sprint', items: targetItems(null), opener: b, place, onPick: (key) => runMove(codes, key.slice(3)) });
      else if (act === 'prio') openMenu({ label: `Priority of ${tickets(n)}`, items: prioItems(codes), opener: b, place, onPick: (key) => runPrio(codes, key.slice(5)) });
      else if (act === 'who') openMenu({ label: `Assign ${tickets(n)} to`, items: whoItems(codes), opener: b, place, onPick: (key) => runWho(codes, key.slice(4)) });
      else if (act === 'more') {
        const fold = document.body.classList.contains('fold');
        const items = fold ? [
          { key: 'all', label: 'Select all', icon: 'list-checks', disabled: n >= selectableCodes().length },
          { key: 'top', label: 'Move to the top', icon: 'arrow-up-to-line' },
          { key: 'bottom', label: 'Move to the bottom', icon: 'arrow-down-to-line' },
          { key: 'who', label: 'Assign to', icon: 'user', submenu: whoItems(codes), subLabel: `Assign ${tickets(n)} to` },
          { separator: true },
        ] : [];
        items.push({ key: 'archive', label: 'Archive', icon: 'archive' }, { key: 'delete', label: 'Delete permanently', icon: 'trash-2', danger: true });
        openMenu({ label: 'More actions', items, opener: b, place, onPick: (key) => onBulkPick(key, codes, { opener: b }) });
      }
    }
  });
  function onBulkPick(key, codes, opts) {
    if (key === 'all') { selectableCodes().forEach((c) => sel.add(c)); syncSelection(); }
    else if (key === 'top' || key === 'bottom') runEdge(codes, key, opts);
    else if (key.startsWith('to:')) runMove(codes, key.slice(3), opts);
    else if (key.startsWith('prio:')) runPrio(codes, key.slice(5), opts);
    else if (key.startsWith('who:')) runWho(codes, key.slice(4), opts);
    else if (key === 'archive' || key === 'delete') openDialog(key, codes, document.activeElement);
  }

  /* Selection */
  function toggleCode(code, shift) {
    if (busy || !isSel(code)) return;
    const order = selectableCodes();
    const a = order.indexOf(anchor);
    const b = order.indexOf(code);
    if (shift && a >= 0 && b >= 0 && a !== b) {
      for (let i = Math.min(a, b); i <= Math.max(a, b); i++) sel.add(order[i]);
    } else if (sel.has(code)) sel.delete(code);
    else sel.add(code);
    anchor = code;
    syncSelection();
  }
  const clearSel = () => { sel.clear(); syncSelection(); };

  /* Moves */
  const snapshot = () => ({ data: clone(data), sel: [...sel], anchor });
  const restoreSnapshot = (s) => { data = clone(s.data); sel.clear(); s.sel.forEach((c) => sel.add(c)); anchor = s.anchor; arrived = new Set(); render(); };

  function doMove(codes, gid) {
    const moved = [];
    const hidden = [];
    for (const c of codes) {
      const from = groupOf(c);
      if (!from || from === gid) continue;
      data.groups[from] = data.groups[from].filter((x) => x !== c);
      if (gid === 'backlog' && T[c].done) { hidden.push(c); sel.delete(c); continue; }
      data.groups[gid].push(c);
      moved.push(c);
    }
    arrived = new Set(moved);
    setTimeout(() => { arrived = new Set(); }, 1100);
    return { moved, hidden, n: moved.length + hidden.length };
  }

  function doEdge(codes, which) {
    const set = new Set(codes);
    let touched = 0;
    for (const g of GROUPS) {
      if (g.state === 'closed') continue;
      const l = data.groups[g.id];
      if (!l.some((c) => set.has(c))) continue;
      touched++;
      const part = (arr) => {
        const s = arr.filter((c) => set.has(c));
        const r = arr.filter((c) => !set.has(c));
        return which === 'top' ? [...s, ...r] : [...r, ...s];
      };
      data.groups[g.id] = [...part(l.filter((c) => !T[c].done)), ...part(l.filter((c) => T[c].done))];
    }
    arrived = new Set(codes);
    setTimeout(() => { arrived = new Set(); }, 1100);
    return touched;
  }

  function moveMessage(codes, gid, res) {
    const g = GROUPS.find((x) => x.id === gid);
    const where = gid === 'backlog' ? 'the backlog' : g.code;
    const what = codes.length === 1 ? codes[0] : tickets(res.n);
    if (res.hidden.length) {
      const h = res.hidden.length;
      return `Moved ${tickets(res.n)} to ${where}. ${h} done ${h === 1 ? 'ticket is' : 'tickets are'} not listed there.`;
    }
    return `Moved ${codes.length === 1 ? what : tickets(res.n)} to ${where}, now ${points(sumPts(data.groups[gid]))}`;
  }

  function finishMove(codes, gid, opts) {
    const snap = snapshot();
    const refuse = opts.refuse && codes.includes(opts.refuse) ? opts.refuse : null;
    const origin = refuse ? { gid: groupOf(refuse), idx: data.groups[groupOf(refuse)].indexOf(refuse) } : null;
    const res = doMove(codes, gid);
    if (res.n === 0) {
      render(opts.focus);
      toast(`${codes.length === 1 ? codes[0] : 'Those tickets'} already in ${gid === 'backlog' ? 'the backlog' : GROUPS.find((x) => x.id === gid).code}`);
      return;
    }
    render(opts.focus);
    if (refuse) {
      setTimeout(() => {
        data.groups[gid] = data.groups[gid].filter((c) => c !== refuse);
        data.groups[origin.gid].splice(origin.idx, 0, refuse);
        refused = new Set([refuse]);
        setTimeout(() => { refused = new Set(); }, 1300);
        render();
        toast(`Moved ${res.n - 1} of ${res.n} tickets. ${refuse} changed elsewhere.`, { kind: 'warning' });
      }, 700);
      return;
    }
    toast(moveMessage(codes, gid, res), res.hidden.length ? { undo: () => { restoreSnapshot(snap); toast('Move undone'); } } : {});
  }

  function finishEdge(codes, which, opts) {
    const touched = doEdge(codes, which);
    render(opts.focus);
    const n = codes.length;
    toast(n === 1 ? `Moved ${codes[0]} to the ${which} of its group`
      : `Moved ${tickets(n)} to the ${which} of ${touched === 1 ? 'its group' : 'their groups'}`);
  }

  function run(n, done, verb = 'Moving') {
    cancelRun();
    busy = { done: Math.min(1, n), total: n, verb };
    updateBar();
    busyTimer = setInterval(() => {
      if (busy.done < busy.total) { busy.done++; updateBar(); return; }
      clearInterval(busyTimer);
      busy = null;
      done();
      updateBar();
      if (lastBarBtn && !$('[data-code]:focus-within', groupsEl) && !bar.inert) lastBarBtn.focus();
    }, 400);
  }
  function cancelRun() { clearInterval(busyTimer); busy = null; }

  function runMove(codes, gid, opts = {}) {
    const list = pageOrder().filter((c) => codes.includes(c) && isSel(c));
    if (!list.length) return;
    run(list.length, () => finishMove(list, gid, opts));
  }
  function runEdge(codes, which, opts = {}) {
    const list = pageOrder().filter((c) => codes.includes(c) && isSel(c));
    if (!list.length) return;
    run(list.length, () => finishEdge(list, which, opts));
  }

  /* Priority, assignee, archive and delete */
  const same = (codes, f) => codes.every((c) => f(T[c]) === f(T[codes[0]]));
  const prioItems = (codes) => PRIOS.map((p) => ({ key: `prio:${p}`, label: cap(p), lead: `<span class="tone-${p}">${ic('p-' + p, 's16')}</span>`, checked: same(codes, (t) => t.prio) && T[codes[0]].prio === p }));
  const whoItems = (codes) => [
    ...TEAM.map((h) => ({ key: `who:${h}`, label: h, lead: `<span class="avatar">${h}</span>`, checked: same(codes, (t) => t.who) && T[codes[0]].who === h })),
    { key: 'who:none', label: 'Unassigned', lead: '<span class="avatar nobody">?</span>', checked: same(codes, (t) => t.who) && T[codes[0]].who === '' },
  ];
  const selected = (codes) => pageOrder().filter((c) => codes.includes(c) && isSel(c));

  function runPrio(codes, p, opts = {}) {
    const l = selected(codes);
    if (!l.length) return;
    if (l.every((c) => T[c].prio === p)) { render(opts.focus); toast(`Those tickets already have priority ${cap(p)}`); return; }
    run(l.length, () => { l.forEach((c) => { T[c].prio = p; }); render(opts.focus); toast(`Set priority ${cap(p)} on ${tickets(l.length)}`); }, 'Updating');
  }
  function runWho(codes, h, opts = {}) {
    const l = selected(codes);
    const who = h === 'none' ? '' : h;
    if (!l.length) return;
    if (l.every((c) => T[c].who === who)) { render(opts.focus); toast(who ? `Those tickets are already assigned to ${who}` : 'Those tickets are already unassigned'); return; }
    run(l.length, () => { l.forEach((c) => { T[c].who = who; }); render(opts.focus); toast(who ? `Assigned ${tickets(l.length)} to ${who}` : `Unassigned ${tickets(l.length)}`); }, 'Updating');
  }

  /* The row that takes focus after rows leave: below the last removed row, else above the first, else the group's chevron */
  function focusAfter(gone) {
    const set = new Set(gone);
    const gid = groupOf(pageOrder().filter((c) => set.has(c)).pop());
    const l = [...partsOf(gid).open, ...partsOf(gid).done];
    const idx = l.map((c, i) => (set.has(c) ? i : -1)).filter((i) => i >= 0);
    const below = l[Math.max(...idx) + 1];
    const above = l[Math.min(...idx) - 1];
    return { gid, code: below || above || null };
  }
  function runRemove(codes, kind, opts = {}) {
    const l = selected(codes);
    if (!l.length) return;
    run(l.length, () => {
      const gone = l.filter((c) => c !== opts.refuse);
      const pick = focusAfter(gone);
      exiting = new Set(gone);
      render();
      setTimeout(() => {
        gone.forEach((c) => { const g = groupOf(c); data.groups[g] = data.groups[g].filter((x) => x !== c); sel.delete(c); });
        exiting = new Set();
        if (opts.refuse) { refused = new Set([opts.refuse]); setTimeout(() => { refused = new Set(); }, 1300); }
        if (pick.code) cur = pick.code;
        render(pick.code);
        if (!pick.code) $(`[data-chevron="${pick.gid}"]`, groupsEl)?.focus();
        const verbed = kind === 'archive' ? 'Archived' : 'Deleted';
        if (opts.refuse) toast(`${verbed} ${gone.length} of ${l.length} tickets. ${opts.refuse} was not found.`, { kind: 'warning' });
        else toast(`${verbed} ${tickets(gone.length)}`);
      }, 280);
    }, kind === 'archive' ? 'Archiving' : 'Deleting');
  }

  /* ConfirmDialog */
  const dlgEl = $('#dialog');
  const dlgWrap = $('#dialogWrap');
  const dlgInput = $('#dlgInput');
  const dlgOk = $('#dlgOk');
  function openDialog(kind, codes, opener) {
    const l = selected(codes);
    const n = l.length;
    const names = list(l);
    const asList = choices.list === 'a';
    const del = kind === 'delete';
    dlg = { kind, codes: l, opener };
    $('#dlgTitle').textContent = del ? `Delete ${tickets(n)} permanently?` : `Archive ${tickets(n)}?`;
    $('#dlgText').textContent = del
      ? (asList ? 'This removes their folders with their documents and comments.' : `This removes the folders of ${names} with their documents and comments.`)
      : (asList ? 'They move to the archived column, hidden from the board.' : `${names} move to the archived column, hidden from the board.`);
    const ul = $('#dlgList');
    ul.hidden = !asList;
    ul.setAttribute('aria-label', 'Tickets');
    ul.innerHTML = l.map((c) => `<li><span class="row-code">${c}</span><span class="dialog-list-title">${T[c].title}</span><span class="badge badge-soft">${T[c].pts}</span></li>`).join('');
    $('#dlgField').hidden = !del;
    $('#dlgFieldLabel').textContent = `Type ${n} to confirm`;
    dlgInput.value = '';
    dlg.need = String(n);
    dlgOk.textContent = del ? 'Delete' : 'Archive';
    dlgOk.className = `btn btn-confirm${del ? ' is-danger' : ''}`;
    dlgOk.disabled = del;
    dlgWrap.hidden = false;
    (del ? dlgInput : $('#dlgCancel')).focus();
  }
  function closeDialog(refocus) {
    if (!dlg) return;
    const d = dlg;
    dlg = null;
    dlgWrap.hidden = true;
    if (refocus && d.opener && document.contains(d.opener)) d.opener.focus();
  }
  dlgInput.addEventListener('input', () => { dlgOk.disabled = dlgInput.value.trim() !== dlg.need; });
  $('#dlgCancel').addEventListener('click', () => closeDialog(true));
  dlgOk.addEventListener('click', () => {
    if (dlgOk.disabled) return;
    const d = dlg;
    closeDialog(false);
    runRemove(d.codes, d.kind);
  });
  dlgWrap.addEventListener('mousedown', (e) => { if (e.target === dlgWrap) closeDialog(true); });
  dlgWrap.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeDialog(true); }
    else if (e.key === 'Enter' && e.target === dlgInput && !dlgOk.disabled) dlgOk.click();
    else if (e.key === 'Tab') {
      const f = $$('button, input', dlgEl).filter((x) => !x.disabled && x.offsetParent !== null);
      const i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
    }
  });

  /* Toast */
  function toast(text, opts = {}) {
    clearTimeout(toastTimer);
    toastEl.className = 'toast' + (opts.kind ? ` is-${opts.kind}` : '');
    toastEl.innerHTML = `<span class="toast-icon">${ic(opts.kind === 'warning' ? 'triangle-alert' : 'check', 's16')}</span><span class="toast-text">${text}</span>${opts.undo ? '<button class="btn btn-small toast-undo" type="button">Undo</button>' : ''}`;
    toastEl.hidden = false;
    if (opts.undo) $('.toast-undo', toastEl).addEventListener('click', () => { hideToast(); opts.undo(); });
    toastTimer = setTimeout(hideToast, opts.undo ? 12000 : 6000);
  }
  function hideToast() { clearTimeout(toastTimer); toastEl.hidden = true; }

  /* Menus */
  let menu = null;
  const targetItems = (from) => [
    { key: 'to:s8', label: 'SPRINT-0008', badge: 'Active', checked: from === null ? undefined : from === 's8' },
    { key: 'to:s9', label: 'SPRINT-0009', checked: from === null ? undefined : from === 's9' },
    { separator: true },
    { key: 'to:backlog', label: 'Backlog', checked: from === null ? undefined : from === 'backlog' },
  ];
  const itemHtml = (it) => {
    if (it.separator) return '<hr class="drop-menu-separator" />';
    const radio = it.checked !== undefined;
    return `<button type="button" class="drop-menu-item${it.danger ? ' is-danger' : ''}" role="${radio ? 'menuitemradio' : 'menuitem'}"${radio ? ` aria-checked="${it.checked}"` : ''} data-key="${it.key}"${it.disabled ? ' disabled' : ''}${it.submenu ? ' aria-haspopup="menu" aria-expanded="false"' : ''} tabindex="-1"><span class="drop-menu-row">${it.icon ? `<span class="drop-menu-lead">${ic(it.icon, 's16')}</span>` : it.lead ? `<span class="drop-menu-lead">${it.lead}</span>` : ''}<span class="drop-menu-label">${it.label}</span>${it.badge ? `<span class="badge badge-primary-soft">${it.badge}</span>` : ''}${it.hint ? `<span class="drop-menu-hint">${it.hint}</span>` : ''}${it.submenu ? ic('chevron-right', 's14 dim') : ''}${it.checked ? `<span class="drop-menu-tick">${ic('check')}</span>` : ''}</span></button>`;
  };
  const bounds = () => {
    if (isPhone()) { const r = frame.getBoundingClientRect(); return { l: Math.max(r.left, 0), t: 0, r: Math.min(r.right, innerWidth), b: innerHeight }; }
    return { l: 0, t: 0, r: innerWidth, b: innerHeight };
  };
  function placeAt(el, p) {
    el.style.left = '0px';
    el.style.top = '0px';
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const B = bounds();
    const m = 8;
    let x;
    let y;
    if (p.mode === 'point') { x = p.x; y = p.y; }
    else if (p.mode === 'above') { x = p.rect.left + p.rect.width / 2 - w / 2; y = p.rect.top - h - 10; }
    else if (p.mode === 'below-end') { x = p.rect.right - w; y = p.rect.bottom + 4; if (y + h > B.b - m) y = p.rect.top - h - 4; }
    else { x = p.rect.right + 2; y = p.rect.top - 5; if (x + w > B.r - m) x = p.rect.left - w - 2; }
    el.style.left = `${Math.round(Math.min(Math.max(x, B.l + m), B.r - m - w))}px`;
    el.style.top = `${Math.round(Math.min(Math.max(y, B.t + m), B.b - m - h))}px`;
  }
  function openMenu(spec) {
    closeMenu(false);
    menu = spec;
    menuEl.setAttribute('aria-label', spec.title || spec.label || 'Actions');
    menuEl.innerHTML = (spec.title ? `<div class="drop-menu-title">${spec.title}</div>` : '') + spec.items.map(itemHtml).join('');
    menuEl.hidden = false;
    sheetOn(menuEl);
    if (!menuEl.classList.contains('is-sheet')) placeAt(menuEl, spec.place);
    spec.opener?.setAttribute('aria-expanded', 'true');
    if (spec.row) $(`[data-code="${spec.row}"]`, groupsEl)?.classList.add('planning-row-open');
    $('.drop-menu-item:not(:disabled)', menuEl)?.focus();
  }
  function closeMenu(refocus) {
    if (!menu) return;
    const m = menu;
    menu = null;
    closeSub();
    menuEl.hidden = true;
    menuEl.classList.remove('is-sheet');
    scrimEl.hidden = true;
    m.opener?.setAttribute('aria-expanded', 'false');
    $$('.planning-row-open', groupsEl).forEach((r) => r.classList.remove('planning-row-open'));
    if (refocus && m.opener && document.contains(m.opener)) m.opener.focus();
  }
  function sheetOn(el) {
    const on = isPhone();
    el.classList.toggle('is-sheet', on);
    scrimEl.hidden = !on;
  }
  function openSub(btn) {
    const it = menu.items.find((x) => x.key === btn.dataset.key);
    if (!it || !it.submenu) return;
    if (isPhone()) {
      menu.parent = it;
      menuEl.setAttribute('aria-label', it.subLabel || it.label);
      menuEl.innerHTML = `<button type="button" class="drop-menu-item drop-menu-back" data-back tabindex="-1"><span class="drop-menu-row"><span class="drop-menu-lead">${ic('chevron-left', 's16')}</span><span class="drop-menu-label">${it.label}</span></span></button>` + it.submenu.map(itemHtml).join('');
      menuEl.scrollTop = 0;
      $$('.drop-menu-item', menuEl)[1]?.focus();
      return;
    }
    $$('[aria-haspopup]', menuEl).forEach((b) => b.setAttribute('aria-expanded', String(b === btn)));
    subEl.setAttribute('aria-label', it.subLabel || it.label);
    subEl.innerHTML = it.submenu.map(itemHtml).join('');
    subEl.hidden = false;
    placeAt(subEl, { mode: 'side', rect: btn.getBoundingClientRect() });
  }
  function closeSub() {
    subEl.hidden = true;
    $$('[aria-haspopup]', menuEl).forEach((b) => b.setAttribute('aria-expanded', 'false'));
  }
  function sheetBack() {
    const it = menu.parent;
    menu.parent = null;
    menuEl.setAttribute('aria-label', menu.title || menu.label || 'Actions');
    menuEl.innerHTML = (menu.title ? `<div class="drop-menu-title">${menu.title}</div>` : '') + menu.items.map(itemHtml).join('');
    $(`[data-key="${it.key}"]`, menuEl)?.focus();
  }
  scrimEl.addEventListener('mousedown', () => closeMenu(true));
  function pickMenu(key) {
    const m = menu;
    closeMenu(true);
    setTimeout(() => m.onPick(key), 0);
  }
  [menuEl, subEl].forEach((panel) => {
    panel.addEventListener('click', (e) => {
      const b = e.target.closest('.drop-menu-item');
      if (!b || b.disabled) return;
      if (b.hasAttribute('data-back')) { sheetBack(); return; }
      if (b.hasAttribute('aria-haspopup')) { openSub(b); if (!isPhone()) $('.drop-menu-item', subEl)?.focus(); return; }
      pickMenu(b.dataset.key);
    });
    panel.addEventListener('mouseover', (e) => {
      if (panel !== menuEl || isPhone()) return;
      const b = e.target.closest('.drop-menu-item');
      if (!b || b.disabled) return;
      if (b.hasAttribute('aria-haspopup')) openSub(b);
      else closeSub();
    });
    panel.addEventListener('keydown', (e) => {
      const items = $$('.drop-menu-item:not(:disabled)', panel);
      const i = items.indexOf(document.activeElement);
      const go = (n) => { e.preventDefault(); items[(n + items.length) % items.length]?.focus(); };
      if (e.key === 'ArrowDown') go(i + 1);
      else if (e.key === 'ArrowUp') go(i < 0 ? -1 : i - 1);
      else if (e.key === 'Home') go(0);
      else if (e.key === 'End') go(items.length - 1);
      else if (e.key === 'ArrowRight' && document.activeElement?.hasAttribute('aria-haspopup')) { e.preventDefault(); openSub(document.activeElement); if (!isPhone()) $('.drop-menu-item', subEl)?.focus(); }
      else if (e.key === 'ArrowLeft' && menu?.parent) { e.preventDefault(); sheetBack(); }
      else if (e.key === 'Escape' && menu?.parent) { e.preventDefault(); e.stopPropagation(); sheetBack(); }
      else if (e.key === 'ArrowLeft' && panel === subEl) { e.preventDefault(); const p = $('[aria-expanded="true"]', menuEl); closeSub(); p?.focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenu(true); }
      else if (e.key === 'Tab') closeMenu(false);
    });
  });
  document.addEventListener('mousedown', (e) => {
    if (!menu || menuEl.contains(e.target) || subEl.contains(e.target)) return;
    if (menu.opener && menu.opener.hasAttribute('data-toggle') && menu.opener.contains(e.target)) return;
    closeMenu(false);
  });
  addEventListener('resize', () => { closeMenu(false); closeDialog(false); syncFrame(); });

  const multiItems = () => [
    { key: 'move-to', label: 'Move to sprint', icon: 'timer', submenu: targetItems(null) },
    { key: 'top', label: 'Move to the top', icon: 'arrow-up-to-line' },
    { key: 'bottom', label: 'Move to the bottom', icon: 'arrow-down-to-line' },
  ];
  function singleItems(code) {
    const g = groupOf(code);
    const closed = g === 's7';
    const items = [{ key: 'open', label: 'Open', icon: 'external-link' }];
    if (!closed) {
      const p = partsOf(g);
      const part = T[code].done ? p.done : p.open;
      const first = part[0] === code;
      const last = part[part.length - 1] === code;
      items.push(
        { key: 'move-to', label: 'Move to sprint', icon: 'timer', submenu: targetItems(g) },
        { key: 'top', label: 'Move to the top of its group', icon: 'arrow-up-down', disabled: first, hint: first ? 'Already first' : '' },
        { key: 'bottom', label: 'Move to the bottom of its group', icon: 'arrow-up-down', disabled: last, hint: last ? 'Already last' : '' },
        { separator: true },
      );
    }
    items.push({ key: 'copy-link', label: 'Copy link', icon: 'link' });
    if (!closed) items.push({ separator: true }, { key: 'archive', label: 'Archive', icon: 'archive' }, { key: 'delete', label: 'Delete permanently', icon: 'trash-2', danger: true });
    return items;
  }
  function rowMenu(code, where, opener) {
    const multi = sel.has(code) && sel.size >= 2;
    const codes = multi ? pageOrder().filter((c) => sel.has(c)) : [code];
    openMenu({
      title: multi ? tickets(codes.length) : null,
      label: multi ? tickets(codes.length) : `Actions for ${code}`,
      items: multi ? [
        ...multiItems(), { separator: true },
        { key: 'prio', label: 'Priority', icon: 'signal', submenu: prioItems(codes), subLabel: `Priority of ${tickets(codes.length)}` },
        { key: 'who', label: 'Assign to', icon: 'user', submenu: whoItems(codes), subLabel: `Assign ${tickets(codes.length)} to` },
        { separator: true },
        { key: 'archive', label: 'Archive', icon: 'archive' },
        { key: 'delete', label: 'Delete permanently', icon: 'trash-2', danger: true },
      ] : singleItems(code),
      opener, place: where, row: code,
      onPick: (key) => {
        if (multi) {
          onBulkPick(key, codes, { focus: code });
          return;
        }
        if (key === 'open') flashOpen(code);
        else if (key === 'copy-link') toast(`Link to ${code} copied`);
        else if (key === 'archive' || key === 'delete') toast(`${key === 'archive' ? 'Archive' : 'Delete permanently'} asks first. The confirmation is not drawn here.`);
        else if (key === 'top' || key === 'bottom') finishEdge([code], key, { focus: code });
        else if (key.startsWith('to:')) finishMove([code], key.slice(3), { focus: code });
      },
    });
  }

  function flashOpen(code) {
    const r = $(`[data-code="${code}"]`, groupsEl);
    if (!r) return;
    r.classList.remove('row-opened');
    void r.offsetWidth;
    r.classList.add('row-opened');
    setTimeout(() => r.classList.remove('row-opened'), 800);
  }

  /* Row events */
  const focusRow = (code) => { cur = code; $(`[data-row="${code}"]`, groupsEl)?.focus(); };
  groupsEl.addEventListener('focusin', (e) => {
    const code = e.target.closest('[data-code]')?.dataset.code;
    if (!code || code === cur) return;
    cur = code;
    $$('[data-row], [data-more]', groupsEl).forEach((el) => { el.tabIndex = (el.dataset.row || el.dataset.more) === code ? 0 : -1; });
  });
  groupsEl.addEventListener('mousedown', (e) => { if (e.shiftKey && e.target.closest('[data-row]')) e.preventDefault(); });
  groupsEl.addEventListener('click', (e) => {
    const check = e.target.closest('[data-check]');
    if (check) { toggleCode(check.dataset.check, e.shiftKey); syncSelection(); return; }
    const more = e.target.closest('[data-more]');
    if (more) {
      if (menu && menu.opener === more) { closeMenu(true); return; }
      rowMenu(more.dataset.more, { mode: 'below-end', rect: more.getBoundingClientRect() }, more);
      return;
    }
    const row = e.target.closest('[data-row]');
    if (!row) return;
    const code = row.dataset.row;
    focusRow(code);
    if ((e.ctrlKey || e.metaKey) && isSel(code)) toggleCode(code, false);
    else if (e.shiftKey && isSel(code)) toggleCode(code, true);
    else flashOpen(code);
  });
  groupsEl.addEventListener('contextmenu', (e) => {
    const r = e.target.closest('[data-code]');
    if (!r) return;
    e.preventDefault();
    const code = r.dataset.code;
    rowMenu(code, { mode: 'point', x: e.clientX, y: e.clientY }, $(`[data-row="${code}"]`, r));
  });
  groupsEl.addEventListener('keydown', (e) => {
    const rowBtn = e.target.closest('[data-row]');
    if (!rowBtn) return;
    const code = rowBtn.dataset.row;
    const order = pageOrder();
    const i = order.indexOf(code);
    const key = e.key;
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      const next = order[i + (key === 'ArrowDown' ? 1 : -1)];
      e.preventDefault();
      if (!next) return;
      if (e.shiftKey && !busy) {
        if (isSel(code)) sel.add(code);
        if (isSel(next)) { sel.add(next); anchor = next; }
        syncSelection();
      }
      focusRow(next);
    } else if ((key === 'x' || key === 'X') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      toggleCode(code, false);
    } else if ((key === 'a' || key === 'A') && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      const g = groupOf(code);
      if (busy || g === 's7') return;
      data.groups[g].forEach((c) => sel.add(c));
      syncSelection();
    } else if (key === 'ContextMenu' || (key === 'F10' && e.shiftKey)) {
      e.preventDefault();
      const r = rowBtn.getBoundingClientRect();
      rowMenu(code, { mode: 'point', x: r.left + 60, y: r.bottom - 4 }, rowBtn);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !e.defaultPrevented && !menu && !dlg && !busy && sel.size) clearSel();
  });

  /* Review controls */
  const barNote = $('#barNote');
  function measureBar() {
    const html = document.documentElement;
    const was = html.dataset.theme;
    html.dataset.theme = 'light';
    const c = bar.cloneNode(true);
    c.removeAttribute('id');
    c.removeAttribute('inert');
    c.classList.add('measure');
    $('[data-bar="all"]', c).querySelector('.compact-only').remove();
    $('.bar-count', c).removeAttribute('id');
    $('.bar-count', c).textContent = '3 selected · 8 points';
    $$('button', c).forEach((b) => { b.disabled = false; });
    document.body.append(c);
    const w = Math.ceil(c.getBoundingClientRect().width);
    c.remove();
    html.dataset.theme = was;
    return w;
  }
  function syncFrame() {
    const r = frame.getBoundingClientRect();
    document.documentElement.style.setProperty('--fx-left', `${r.left}px`);
    document.documentElement.style.setProperty('--fx-width', `${r.width}px`);
    const w = r.width;
    document.body.classList.toggle('icons', w <= 640 || (choices.narrow === 'a' && barWidth > 0 && w < barWidth + 24));
    document.body.classList.toggle('fold', choices.phone === 'a' && w <= 480);
    if (!menuEl.hidden || !dlgWrap.hidden) return;
    updateBar();
  }
  function measureAll() {
    barWidth = measureBar();
    barNote.textContent = `The labelled bar needs ${barWidth} px`;
    syncFrame();
  }
  $('#panelToggle').addEventListener('click', (e) => {
    const body = $('#panelBody');
    const open = body.hidden;
    body.hidden = !open;
    e.currentTarget.setAttribute('aria-expanded', String(open));
  });
  $('#panelBody').addEventListener('change', (e) => {
    const { name, value } = e.target;
    if (name === 'theme') document.documentElement.dataset.theme = value;
    if (name === 'width') {
      document.body.classList.toggle('framed', value !== 'full');
      document.body.classList.toggle('phone', value === '390');
      document.body.classList.toggle('w800', value === '800');
      closeMenu(false);
      requestAnimationFrame(syncFrame);
    }
    if (name in choices) {
      choices[name] = value;
      if (name === 'assignee') {
        const t = value === 'a' ? 'Assign to' : 'Assignee';
        $('#assignLabel').textContent = t;
        const b = $('[data-bar="who"]');
        b.setAttribute('aria-label', t);
        b.title = t;
        measureAll();
      }
      syncFrame();
    }
  });
  const CHOICE_LINES = [['phone', 'Phone bar'], ['assignee', 'Assignee button text'], ['list', 'Dialog list'], ['narrow', 'Bar at 800 px']];
  $('#copyChoices').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const text = CHOICE_LINES.map(([name, label]) => {
      const input = $(`input[name="${name}"]:checked`);
      return `${label}: ${input.parentElement.textContent.trim()}`;
    }).join('\n');
    try { await navigator.clipboard.writeText(text); } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.append(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    btn.textContent = 'Copied';
    clearTimeout(btn.timer);
    btn.timer = setTimeout(() => { btn.textContent = 'Copy choices'; }, 2000);
  });

  function reset() {
    data = { groups: clone(SEED) };
    for (const [c, o] of Object.entries(ORIGINAL)) Object.assign(T[c], o);
    sel.clear(); anchor = null; arrived = new Set(); refused = new Set(); exiting = new Set();
  }
  const three = () => { reset(); ['DEV-0208', 'DEV-0216', 'DEV-0044'].forEach((c) => sel.add(c)); anchor = 'DEV-0044'; };
  $('#panelBody').addEventListener('click', (e) => {
    const b = e.target.closest('[data-scenario]');
    if (!b) return;
    cancelRun();
    closeMenu(false);
    closeDialog(false);
    hideToast();
    const s = b.dataset.scenario;
    if (s === 'none') { reset(); render(); }
    else if (s === 'three') { three(); render(); }
    else if (s === 'updating') { three(); busy = { done: 2, total: 3, verb: 'Updating' }; render(); updateBar(); }
    else if (s === 'archive' || s === 'delete') {
      three();
      render();
      const more = $('[data-bar="more"]');
      lastBarBtn = more;
      openDialog(s, [...sel], more);
    } else if (s === 'refused') {
      reset();
      ['DEV-0042', 'DEV-0044', 'DEV-0047'].forEach((c) => sel.add(c));
      render();
      lastBarBtn = null;
      runRemove([...sel], 'archive', { refuse: 'DEV-0044' });
    } else if (s === 'menu') {
      three();
      render();
      const more = $('[data-more="DEV-0044"]', groupsEl);
      more.scrollIntoView({ block: 'center' });
      rowMenu('DEV-0044', { mode: 'below-end', rect: more.getBoundingClientRect() }, more);
    }
  });

  render();
  measureAll();
  if (document.fonts) document.fonts.ready.then(measureAll);
})();
