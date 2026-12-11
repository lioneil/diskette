'use strict';
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const ic = (n, c = '') => `<svg class="i ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const tickets = (n) => (n === 1 ? '1 ticket' : `${n} tickets`);
  const points = (n) => (n === 1 ? '1 point' : `${n} points`);
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  const LANES = [
    { id: 'backlog', name: 'Backlog', dot: 'var(--lane-backlog)' },
    { id: 'todo', name: 'Todo', dot: 'var(--lane-todo)' },
    { id: 'progress', name: 'In Progress', dot: 'var(--lane-in-progress)' },
    { id: 'review', name: 'Review', dot: 'var(--lane-review)' },
    { id: 'done', name: 'Done', dot: 'var(--lane-done)' },
  ];
  const laneById = (id) => LANES.find((l) => l.id === id);

  /* code, type, title, labels, priority, assignee, points, sprint */
  const ROWS = [
    ['INK-0003', 'feature', 'Saved filters for the board', ['web', 'server'], 'medium', '', 5, ''],
    ['INK-0007', 'task', 'Cache the ticket index', ['server'], 'low', 'JD', 3, ''],
    ['INK-0009', 'bug', 'Label chips overflow at 390 px', ['web'], 'trivial', 'MR', 2, ''],
    ['INK-0011', 'feature', 'Keyboard shortcut for a new ticket', ['web', 'a11y'], 'medium', '', 3, ''],
    ['INK-0012', 'bug', 'Drawer loses focus on save', ['web', 'a11y'], 'high', 'AK', 2, 'Sprint 8'],
    ['INK-0014', 'task', 'Split the board store by lane', ['web', 'refactor'], 'low', 'JD', 3, 'Sprint 8'],
    ['INK-0016', 'feature', 'Bulk archive from the board', ['web', 'cli'], 'medium', 'AK', 8, ''],
    ['INK-0018', 'bug', 'Toast covers the footer', ['web'], 'trivial', '', 1, ''],
    ['INK-0010', 'feature', 'Select several cards and move them', ['web'], 'high', 'JD', 8, 'Sprint 8'],
    ['INK-0020', 'bug', 'Sprint dates wrong across a year end', ['server'], 'high', 'MR', 3, 'Sprint 8'],
    ['INK-0022', 'task', 'Lint rule for shared classes', ['tooling'], 'low', 'JD', 2, ''],
    ['INK-0021', 'feature', 'Filter menus on the Planning header', ['web', 'planning'], 'high', 'JD', 5, 'Sprint 8'],
    ['INK-0024', 'task', 'Move the sprint tally into a composable', ['web', 'refactor'], 'medium', 'MR', 2, ''],
    ['INK-0026', 'bug', 'Row menu stays open after a drop', ['web'], 'high', 'AK', 3, 'Sprint 8'],
    ['INK-0001', 'task', 'Document the Planning shortcuts', ['docs'], 'low', 'AK', 1, ''],
    ['INK-0002', 'bug', 'Archive loses the epic link', ['server'], 'medium', 'AK', 2, ''],
    ['INK-0004', 'feature', 'Planning page shell', ['web'], 'high', 'JD', 5, ''],
    ['INK-0005', 'task', 'Upgrade the test runner', ['tooling'], 'low', '', 2, ''],
  ];
  const T = {};
  ROWS.forEach(([code, type, title, labels, prio, who, pts, sprint]) => { T[code] = { code, type, title, labels, prio, who, pts, sprint }; });
  const SEED = {
    backlog: ['INK-0003', 'INK-0007', 'INK-0009', 'INK-0011'],
    todo: ['INK-0012', 'INK-0014', 'INK-0016', 'INK-0018'],
    progress: ['INK-0010', 'INK-0020', 'INK-0022'],
    review: ['INK-0021', 'INK-0024', 'INK-0026'],
    done: ['INK-0001', 'INK-0002', 'INK-0004', 'INK-0005'],
  };
  const OPEN = 'INK-0010';

  /* State */
  let data = clone(SEED);
  const sel = new Set();
  let anchor = null;
  let busy = null;
  let busyTimer = null;
  let arrived = new Set();
  let refused = new Set();
  let lastBarBtn = null;
  let toastTimer = null;
  let longPressed = false;
  const collapsed = new Set();
  const opt = { readonly: false, refuse: false, narrowBar: 'a' };
  let dlg = null;
  const WHO = ['AK', 'JD', 'MR'];
  const PRIOS = ['critical', 'high', 'medium', 'low', 'trivial'];
  const refuseCode = (list) => (opt.refuse && list.length >= 2 ? (list.includes('INK-0016') ? 'INK-0016' : list[list.length - 1]) : null);

  const frame = $('#frame');
  const board = $('#board');
  const bar = $('#bar');
  const barWrap = $('#barWrap');
  const barCount = $('#barCount');
  const toastEl = $('#toast');
  const menuEl = $('#menu');
  const subEl = $('#submenu');
  const isPhone = () => document.body.classList.contains('phone');
  const narrow = () => frame.getBoundingClientRect().width <= 760;

  const laneOf = (code) => LANES.find((l) => data[l.id].includes(code)).id;
  const order = () => LANES.flatMap((l) => data[l.id]);
  const selected = () => order().filter((c) => sel.has(c));
  const sumPts = (codes) => codes.reduce((n, c) => n + T[c].pts, 0);

  /* Rendering */
  const cardHtml = (code) => {
    const t = T[code];
    const cls = ['kanban-card', code === OPEN ? 'is-open' : '', sel.has(code) ? 'is-selected' : '', arrived.has(code) ? 'is-arrived' : '', refused.has(code) ? 'is-refused' : ''].join(' ');
    return `<li><a class="${cls}" href="#${code}" tabindex="0" data-card="${code}" aria-label="${code}, ${t.title}${sel.has(code) ? ', selected' : ''}">
      <div class="kanban-card-stack">
        <div class="kanban-card-top"><span class="kanban-card-id"><span class="t-${t.type}">${ic('t-' + t.type, 's16')}</span>${code}</span>${t.pts ? `<span class="badge badge-soft" title="${points(t.pts)}">${t.pts}</span>` : ''}</div>
        <p class="kanban-card-title">${t.title}</p>
        <div class="kanban-card-labels">${t.labels.map((l) => `<span class="chip">${l}</span>`).join('')}</div>
        <div class="kanban-card-meta"><span class="kanban-card-stats"><span class="kanban-card-priority tone-${t.prio}">${ic('p-' + t.prio, 's14')}${cap(t.prio)}</span>${t.sprint ? `<span class="kanban-card-sprint">${ic('timer', 's14')}${t.sprint}</span>` : ''}</span>${t.who ? `<span class="avatar" title="${t.who}">${t.who}</span>` : ''}</div>
      </div></a></li>`;
  };
  const laneHtml = (l) => `<section class="lane${collapsed.has(l.id) ? ' is-collapsed' : ''}" data-lane="${l.id}" aria-label="${l.name}">
    <header class="lane-head"><span class="dot" style="background:${l.dot}"></span><h4 class="lane-title">${l.name}</h4><span class="lane-count">${data[l.id].length}</span>
      <button type="button" class="btn btn-icon lane-toggle" data-fold="${l.id}" aria-expanded="${!collapsed.has(l.id)}" aria-label="${collapsed.has(l.id) ? 'Expand' : 'Collapse'} ${l.name}">${ic('chevrons-left-right', 's16')}</button></header>
    <ul class="lane-cards" data-lane-cards="${l.id}">${data[l.id].map(cardHtml).join('')}</ul>
    <footer class="lane-foot"><button type="button" class="btn btn-small" data-new="${l.id}">${ic('plus', 's16')} New ticket</button></footer></section>`;

  function render(focus) {
    const ae = document.activeElement;
    const restore = focus || (ae && board.contains(ae) ? ae.closest('[data-card]')?.dataset.card : null);
    const left = board.scrollLeft;
    board.innerHTML = LANES.map(laneHtml).join('');
    board.scrollLeft = left;
    updateBar();
    if (restore) $(`[data-card="${restore}"]`, board)?.focus({ preventScroll: true });
  }

  function syncSelection() {
    if (opt.readonly) sel.clear();
    for (const code of [...sel]) if (!order().includes(code)) sel.delete(code);
    $$('[data-card]', board).forEach((a) => {
      const on = sel.has(a.dataset.card);
      a.classList.toggle('is-selected', on);
      a.setAttribute('aria-label', `${a.dataset.card}, ${T[a.dataset.card].title}${on ? ', selected' : ''}`);
    });
    updateBar();
  }

  /* The selection bar */
  const barButtons = () => $$('[data-bar]', bar).filter((b) => !b.hidden);
  function updateBar() {
    const n = sel.size;
    const open = !opt.readonly && (n > 0 || !!busy);
    barWrap.dataset.open = String(open);
    document.body.classList.toggle('has-bar', open);
    bar.inert = !open;
    if (!open) return;
    const nr = narrow();
    const show = { prio: !nr || opt.narrowBar === 'a', who: !nr };
    $('[data-bar="prio"]', bar).hidden = !show.prio;
    $('[data-bar="who"]', bar).hidden = !show.who;
    $('#barSepFirst').hidden = nr;
    if (busy) barCount.textContent = `${busy.verb} ${busy.done} of ${busy.total}`;
    else barCount.textContent = `${n} selected · ${points(sumPts([...sel]))}`;
    barButtons().forEach((b) => { b.disabled = !!busy; });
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
    if (b.dataset.bar === 'clear') { clearSel(); return; }
    if (menu && menu.opener === b) { closeMenu(true); return; }
    const codes = selected();
    const br = b.getBoundingClientRect();
    const kind = b.dataset.bar;
    const spec = kind === 'move' ? { label: 'Move to', items: laneItems(null) }
      : kind === 'prio' ? { label: `Priority of ${tickets(codes.length)}`, items: prioItems(codes) }
      : kind === 'who' ? { label: `Assign ${tickets(codes.length)} to`, items: whoItems(codes) }
      : { label: 'More actions', items: moreItems(codes) };
    openMenu({
      ...spec, opener: b,
      place: { mode: 'above', rect: { left: br.left, width: br.width, top: bar.getBoundingClientRect().top } },
      onPick: (key) => bulkPick(key, codes, undefined, b),
    });
  });

  /* Selection */
  function toggleCode(code, shift) {
    if (busy || opt.readonly) return;
    const all = order();
    const a = all.indexOf(anchor);
    const b = all.indexOf(code);
    if (shift && a >= 0 && a !== b) {
      for (let i = Math.min(a, b); i <= Math.max(a, b); i++) sel.add(all[i]);
    } else if (sel.has(code)) sel.delete(code);
    else sel.add(code);
    anchor = code;
    syncSelection();
  }
  const clearSel = () => { sel.clear(); syncSelection(); };

  /* Moves */
  const flash = (code, cls) => {
    const el = $(`[data-card="${code}"]`, board);
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), 1500);
  };

  function run(n, done, verb = 'Moving') {
    clearInterval(busyTimer);
    busy = { done: 1, total: n, verb };
    updateBar();
    const step = Math.round(1000 / n);
    busyTimer = setInterval(() => {
      if (busy.done < busy.total) { busy.done++; updateBar(); return; }
      clearInterval(busyTimer);
      busy = null;
      done();
      updateBar();
      if (lastBarBtn && !board.contains(document.activeElement) && !bar.inert) lastBarBtn.focus();
    }, step);
  }

  function runMove(codes, lid, focus) {
    const lane = laneById(lid);
    const list = order().filter((c) => codes.includes(c) && laneOf(c) !== lid);
    if (!list.length) {
      toast(codes.length === 1 ? `${codes[0]} is already in ${lane.name}` : `Those tickets are already in ${lane.name}`, { kind: 'note' });
      return;
    }
    const stay = refuseCode(list);
    const go = list.filter((c) => c !== stay);
    run(list.length, () => {
      go.forEach((c) => { data[laneOf(c)] = data[laneOf(c)].filter((x) => x !== c); data[lid].push(c); });
      arrived = new Set(go);
      refused = new Set(stay ? [stay] : []);
      setTimeout(() => { arrived = new Set(); refused = new Set(); }, 1500);
      render(focus);
      if (stay) toast(`Moved ${go.length} of ${list.length} tickets. ${stay} follows its tickets.`, { kind: 'warning' });
      else toast(`Moved ${list.length === 1 ? list[0] : tickets(list.length)} to ${lane.name}`);
    });
  }

  /* Priority, Assign to, Archive and Delete permanently */
  const shared = (codes, f) => (codes.every((c) => f(T[c]) === f(T[codes[0]])) ? f(T[codes[0]]) : null);
  const prioItems = (codes) => {
    const now = shared(codes, (t) => t.prio);
    return PRIOS.map((p) => ({ key: `prio:${p}`, label: cap(p), icon: `p-${p}`, tone: p, checked: now === p }));
  };
  const whoItems = (codes) => {
    const now = shared(codes, (t) => t.who);
    return [...WHO.map((w) => ({ key: `who:${w}`, label: w, checked: now === w })), { key: 'who:', label: 'Unassigned', checked: now === '' }];
  };
  const moreItems = (codes) => {
    const items = [];
    if (narrow()) {
      if (opt.narrowBar === 'b') items.push({ key: 'priority', label: 'Priority', icon: 'signal', submenu: prioItems(codes), submenuLabel: `Priority of ${tickets(codes.length)}` });
      items.push({ key: 'assign', label: 'Assign to', icon: 'user', submenu: whoItems(codes), submenuLabel: `Assign ${tickets(codes.length)} to` });
      items.push({ separator: true });
    }
    items.push({ key: 'archive', label: 'Archive', icon: 'archive' }, { key: 'delete', label: 'Delete permanently', icon: 'trash-2', danger: true });
    return items;
  };
  function bulkPick(key, codes, focus, opener) {
    if (key.startsWith('to:')) runMove(codes, key.slice(3), focus);
    else if (key.startsWith('prio:')) runSetField(codes, 'prio', key.slice(5), focus);
    else if (key.startsWith('who:')) runSetField(codes, 'who', key.slice(4), focus);
    else if (key === 'archive' || key === 'delete') openDialog(key, codes, opener);
  }

  function runSetField(codes, field, value, focus) {
    const one = codes.length === 1 ? codes[0] : null;
    const list = order().filter((c) => codes.includes(c) && T[c][field] !== value);
    const shown = field === 'prio' ? cap(value) : value;
    if (!list.length) {
      let text;
      if (field === 'prio') text = one ? `${one} already has priority ${shown}` : `Those tickets already have priority ${shown}`;
      else if (one) text = value ? `${one} is already assigned to ${value}` : `${one} is already unassigned`;
      else text = value ? `Those tickets are already assigned to ${value}` : 'Those tickets are already unassigned';
      toast(text, { kind: 'note' });
      return;
    }
    const stay = refuseCode(list);
    const go = list.filter((c) => c !== stay);
    run(list.length, () => {
      go.forEach((c) => { T[c][field] = value; });
      arrived = new Set(go);
      refused = new Set(stay ? [stay] : []);
      setTimeout(() => { arrived = new Set(); refused = new Set(); }, 1500);
      render(focus);
      const of = stay ? `${go.length} of ${list.length} tickets` : (one || tickets(go.length));
      let text = `Set priority ${shown} on ${of}`;
      if (field === 'who') text = value ? `Assigned ${of} to ${value}` : `Unassigned ${of}`;
      if (stay) toast(`${text}. ${stay} changed elsewhere.`, { kind: 'warning' });
      else toast(text);
    }, 'Updating');
  }

  function runRemove(codes, kind) {
    const list = order().filter((c) => codes.includes(c));
    const del = kind === 'delete';
    const stay = refuseCode(list);
    const gone = list.filter((c) => c !== stay);
    const one = list.length === 1 ? list[0] : null;
    // Where focus goes: the card after the last removed card in its lane, else the card before the first, else the lane's fold button.
    const before = Object.fromEntries(LANES.map((l) => [l.id, data[l.id].slice()]));
    const lastGone = gone[gone.length - 1];
    const firstGone = gone[0];
    const pick = () => {
      if (!gone.length) return null;
      const lane = laneOf(lastGone);
      const rows = before[lane];
      const after = rows.slice(rows.indexOf(lastGone) + 1).find((c) => !gone.includes(c));
      if (after) return { card: after };
      const lane2 = laneOf(firstGone);
      const r2 = before[lane2];
      const prev = r2.slice(0, r2.indexOf(firstGone)).reverse().find((c) => !gone.includes(c));
      return prev ? { card: prev } : { fold: lane2 };
    };
    const target = pick();
    run(list.length, () => {
      gone.forEach((c) => { data[laneOf(c)] = data[laneOf(c)].filter((x) => x !== c); sel.delete(c); });
      refused = new Set(stay ? [stay] : []);
      setTimeout(() => { refused = new Set(); }, 1500);
      render();
      syncSelection();
      const done = del ? 'Deleted' : 'Archived';
      if (stay && !gone.length) toast(`Could not ${del ? 'delete' : 'archive'} ${one || 'the tickets'}. ${stay} changed elsewhere.`, { kind: 'warning' });
      else if (stay) toast(`${done} ${gone.length} of ${list.length} tickets. ${stay} changed elsewhere.`, { kind: 'warning' });
      else toast(`${done} ${one || tickets(gone.length)}`);
      if (target) {
        const el = target.card ? $(`[data-card="${target.card}"]`, board) : $(`[data-fold="${target.fold}"]`, board);
        if (el) {
          el.focus({ preventScroll: true });
          el.classList.add('show-focus');
          el.addEventListener('blur', () => el.classList.remove('show-focus'), { once: true });
        }
      } else if (dlgOpener && document.contains(dlgOpener) && !dlgOpener.closest('.bar')) dlgOpener.focus();
    }, del ? 'Deleting' : 'Archiving');
  }

  /* ConfirmDialog */
  let dlgOpener = null;
  const dlgEl = $('#dialog');
  const dlgWrap = $('#dialogWrap');
  const dlgInput = $('#dlgInput');
  const dlgOk = $('#dlgOk');
  function openDialog(kind, codes, opener) {
    const l = order().filter((c) => codes.includes(c));
    const n = l.length;
    const del = kind === 'delete';
    const one = n === 1 ? l[0] : null;
    dlg = { kind, codes: l, opener };
    dlgOpener = opener;
    $('#dlgTitle').textContent = one ? (del ? `Delete ${one} permanently?` : `Archive ${one}?`) : (del ? `Delete ${tickets(n)} permanently?` : `Archive ${tickets(n)}?`);
    $('#dlgText').textContent = del
      ? (one ? "This removes the ticket's folder with its documents and comments." : 'This removes their folders with their documents and comments.')
      : (one ? 'It moves to the archived column, hidden from the board.' : 'They move to the archived column, hidden from the board.');
    const ul = $('#dlgList');
    ul.hidden = !!one;
    ul.setAttribute('aria-label', 'Tickets');
    ul.innerHTML = l.map((c) => `<li><span class="row-code">${c}</span><span class="dialog-list-title">${T[c].title}</span><span class="badge badge-soft">${T[c].pts}</span></li>`).join('');
    dlg.need = one || String(n);
    $('#dlgField').hidden = !del;
    $('#dlgFieldLabel').textContent = `Type ${dlg.need} to confirm`;
    dlgInput.value = '';
    dlgOk.textContent = del ? 'Delete' : 'Archive';
    dlgOk.className = `btn btn-confirm${del ? ' is-danger' : ''}`;
    dlgOk.disabled = del;
    dlgWrap.hidden = false;
    document.body.classList.add('has-dialog');
    (del ? dlgInput : $('#dlgCancel')).focus();
  }
  function closeDialog(refocus) {
    if (!dlg) return;
    const d = dlg;
    dlg = null;
    dlgWrap.hidden = true;
    document.body.classList.remove('has-dialog');
    if (refocus && d.opener && document.contains(d.opener)) d.opener.focus();
  }
  dlgInput.addEventListener('input', () => { if (dlg) dlgOk.disabled = dlgInput.value.trim() !== dlg.need; });
  $('#dlgCancel').addEventListener('click', () => closeDialog(true));
  dlgOk.addEventListener('click', () => {
    if (dlgOk.disabled || !dlg) return;
    const d = dlg;
    closeDialog(false);
    runRemove(d.codes, d.kind);
  });
  dlgWrap.addEventListener('mousedown', (e) => { if (e.target === dlgWrap) closeDialog(true); });
  dlgWrap.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeDialog(true); }
    else if (e.key === 'Enter' && e.target === dlgInput) { e.preventDefault(); if (!dlgOk.disabled) dlgOk.click(); }
    else if (e.key === 'Tab') {
      const f = $$('button, input', dlgEl).filter((x) => !x.disabled && x.offsetParent !== null);
      const i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
    }
  });

  function moveEdge(code, which) {
    const lid = laneOf(code);
    const rest = data[lid].filter((c) => c !== code);
    data[lid] = which === 'top' ? [code, ...rest] : [...rest, code];
    arrived = new Set([code]);
    setTimeout(() => { arrived = new Set(); }, 1500);
    render(code);
    toast(`Moved ${code} to the ${which} of ${laneById(lid).name}`);
  }

  /* Toast */
  function toast(text, opts = {}) {
    clearTimeout(toastTimer);
    toastEl.className = 'toast' + (opts.kind ? ` is-${opts.kind}` : '');
    const icon = opts.kind === 'warning' ? 'triangle-alert' : opts.kind === 'note' ? 'info' : 'check';
    toastEl.innerHTML = `<span class="toast-icon">${ic(icon, 's16')}</span><span class="toast-text">${text}</span>`;
    toastEl.hidden = false;
    toastTimer = setTimeout(hideToast, opts.kind === 'note' ? 3500 : 6000);
  }
  function hideToast() { clearTimeout(toastTimer); toastEl.hidden = true; }
  const noteOpen = (code) => { flash(code, 'is-flash'); toast('Opens the ticket in the drawer, as today', { kind: 'note' }); };

  /* Menus */
  let menu = null;
  const laneItems = (from) => LANES.map((l) => ({ key: `to:${l.id}`, label: l.name, dot: l.dot, checked: from === null ? undefined : from === l.id }));
  const itemHtml = (it) => {
    if (it.separator) return '<hr class="drop-menu-separator" />';
    const radio = it.checked !== undefined;
    const lead = it.dot ? `<span class="drop-menu-lead"><span class="dot" style="background:${it.dot}"></span></span>` : it.icon ? `<span class="drop-menu-lead"${it.tone ? ` style="color:var(--priority-${it.tone})"` : ''}>${ic(it.icon, 's16')}</span>` : '';
    return `<button type="button" class="drop-menu-item${it.danger ? ' is-danger' : ''}" role="${radio ? 'menuitemradio' : 'menuitem'}"${radio ? ` aria-checked="${it.checked}"` : ''} data-key="${it.key}"${it.disabled ? ' disabled' : ''}${it.submenu ? ' aria-haspopup="menu" aria-expanded="false"' : ''} tabindex="-1"><span class="drop-menu-row">${lead}<span class="drop-menu-label">${it.label}</span>${it.hint ? `<span class="drop-menu-hint">${it.hint}</span>` : ''}${it.submenu ? ic('chevron-right', 's14 dim') : ''}${it.checked ? `<span class="drop-menu-tick">${ic('check')}</span>` : ''}</span></button>`;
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
    placeAt(menuEl, spec.place);
    spec.opener?.setAttribute('aria-expanded', 'true');
    if (spec.card) $(`[data-card="${spec.card}"]`, board)?.classList.add('is-menu-open');
    $('.drop-menu-item:not(:disabled)', menuEl)?.focus();
  }
  function closeMenu(refocus) {
    if (!menu) return;
    const m = menu;
    menu = null;
    closeSub();
    menuEl.hidden = true;
    m.opener?.setAttribute('aria-expanded', 'false');
    $$('.is-menu-open', board).forEach((r) => r.classList.remove('is-menu-open'));
    if (refocus && m.opener && document.contains(m.opener)) m.opener.focus();
  }
  function openSub(btn) {
    const it = menu.items.find((x) => x.key === btn.dataset.key);
    if (!it || !it.submenu) return;
    $$('[aria-haspopup]', menuEl).forEach((b) => b.setAttribute('aria-expanded', String(b === btn)));
    subEl.setAttribute('aria-label', it.submenuLabel || it.label);
    subEl.innerHTML = it.submenu.map(itemHtml).join('');
    subEl.hidden = false;
    placeAt(subEl, { mode: 'side', rect: btn.getBoundingClientRect() });
  }
  function closeSub() {
    subEl.hidden = true;
    $$('[aria-haspopup]', menuEl).forEach((b) => b.setAttribute('aria-expanded', 'false'));
  }
  function pickMenu(key) {
    const m = menu;
    closeMenu(m.opener && m.opener.hasAttribute('data-toggle'));
    setTimeout(() => m.onPick(key), 0);
  }
  [menuEl, subEl].forEach((panel) => {
    panel.addEventListener('click', (e) => {
      const b = e.target.closest('.drop-menu-item');
      if (!b || b.disabled) return;
      if (b.hasAttribute('aria-haspopup')) { openSub(b); $('.drop-menu-item', subEl)?.focus(); return; }
      pickMenu(b.dataset.key);
    });
    panel.addEventListener('mouseover', (e) => {
      if (panel !== menuEl) return;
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
      else if (e.key === 'ArrowRight' && document.activeElement?.hasAttribute('aria-haspopup')) { e.preventDefault(); openSub(document.activeElement); $('.drop-menu-item', subEl)?.focus(); }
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
  addEventListener('resize', () => { closeMenu(false); closeDialog(false); syncFrame(); updateBar(); });

  /* The card menus */
  const selectedMenu = (codes) => ({
    title: tickets(codes.length),
    label: `Actions for ${tickets(codes.length)}`,
    items: [
      { key: 'move-to', label: 'Move to', icon: 'columns-3', submenu: laneItems(null), submenuLabel: `Move ${tickets(codes.length)} to` },
      { separator: true },
      { key: 'priority', label: 'Priority', icon: 'signal', submenu: prioItems(codes), submenuLabel: `Priority of ${tickets(codes.length)}` },
      { key: 'assign', label: 'Assign to', icon: 'user', submenu: whoItems(codes), submenuLabel: `Assign ${tickets(codes.length)} to` },
      { separator: true },
      { key: 'archive', label: 'Archive', icon: 'archive' },
      { key: 'delete', label: 'Delete permanently', icon: 'trash-2', danger: true },
    ],
  });
  function singleItems(code) {
    const lid = laneOf(code);
    const list = data[lid];
    const items = [{ key: 'open', label: 'Open', icon: 'external-link' }];
    if (opt.readonly) return [...items, { key: 'copy-link', label: 'Copy link', icon: 'link' }, { key: 'copy-path', label: 'Copy file path', icon: 'file-text' }];
    items.push({ key: 'select', label: sel.has(code) ? 'Deselect' : 'Select', icon: 'square-check' });
    const first = list[0] === code;
    const last = list[list.length - 1] === code;
    items.push(
      { key: 'move-to', label: 'Move to', icon: 'columns-3', submenu: laneItems(lid) },
      { key: 'top', label: 'Move to the top of its lane', icon: 'arrow-up-down', disabled: first, hint: first ? 'Already first' : '' },
      { key: 'bottom', label: 'Move to the bottom of its lane', icon: 'arrow-up-down', disabled: last, hint: last ? 'Already last' : '' },
      { key: 'priority', label: 'Priority', icon: 'signal', submenu: prioItems([code]) },
      { key: 'assign', label: 'Assign to', icon: 'user', submenu: whoItems([code]) },
      { separator: true },
      { key: 'copy-link', label: 'Copy link', icon: 'link' },
      { key: 'copy-path', label: 'Copy file path', icon: 'file-text' },
      { separator: true },
      { key: 'archive', label: 'Archive', icon: 'archive' },
      { key: 'delete', label: 'Delete permanently', icon: 'trash-2', danger: true },
    );
    return items;
  }
  function cardMenu(code, where, opener) {
    const card0 = opener;
    const multi = !opt.readonly && sel.has(code) && sel.size >= 2;
    const codes = selected();
    const spec = multi ? selectedMenu(codes) : { label: `Actions for ${code}`, items: singleItems(code) };
    openMenu({
      ...spec, opener, place: where, card: code,
      onPick: (key) => {
        if (multi) { bulkPick(key, codes, code, card0); return; }
        if (key === 'open') noteOpen(code);
        else if (key === 'select') toggleCode(code, false);
        else if (key === 'copy-link') toast(`Link to ${code} copied`);
        else if (key === 'copy-path') toast(`Path to ${code} copied`);
        else if (key === 'archive' || key === 'delete') openDialog(key, [code], card0);
        else if (key === 'top' || key === 'bottom') moveEdge(code, key);
        else if (key.startsWith('to:')) runMove([code], key.slice(3), code);
        else if (key.startsWith('prio:')) runSetField([code], 'prio', key.slice(5), code);
        else if (key.startsWith('who:')) runSetField([code], 'who', key.slice(4), code);
      },
    });
  }

  /* Card events */
  board.addEventListener('mousedown', (e) => { if (e.shiftKey && e.target.closest('[data-card]')) e.preventDefault(); });
  board.addEventListener('click', (e) => {
    const fold = e.target.closest('[data-fold]');
    if (fold) { const id = fold.dataset.fold; if (collapsed.has(id)) collapsed.delete(id); else collapsed.add(id); render(); return; }
    if (e.target.closest('[data-new]')) { toast('Opens the new ticket form, as today', { kind: 'note' }); return; }
    const card = e.target.closest('[data-card]');
    if (!card) return;
    e.preventDefault();
    if (longPressed) { longPressed = false; return; }
    const code = card.dataset.card;
    card.focus();
    if (!opt.readonly && (e.ctrlKey || e.metaKey)) toggleCode(code, false);
    else if (!opt.readonly && e.shiftKey) toggleCode(code, true);
    else if (!opt.readonly && narrow() && sel.size) toggleCode(code, false);
    else noteOpen(code);
  });
  board.addEventListener('contextmenu', (e) => {
    const card = e.target.closest('[data-card]');
    if (!card) return;
    e.preventDefault();
    cardMenu(card.dataset.card, { mode: 'point', x: e.clientX, y: e.clientY }, card);
  });

  /* A long press opens the card menu at narrow widths */
  let press = null;
  board.addEventListener('pointerdown', (e) => {
    const card = e.target.closest('[data-card]');
    if (!card || !narrow() || e.button > 0) return;
    const x = e.clientX;
    const y = e.clientY;
    clearTimeout(press?.timer);
    press = { x, y, timer: setTimeout(() => { longPressed = true; cardMenu(card.dataset.card, { mode: 'point', x, y }, card); }, 500) };
  });
  board.addEventListener('pointermove', (e) => { if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) { clearTimeout(press.timer); press = null; } });
  ['pointerup', 'pointercancel'].forEach((n) => board.addEventListener(n, () => { clearTimeout(press?.timer); press = null; }));

  board.addEventListener('keydown', (e) => {
    const card = e.target.closest('[data-card]');
    if (!card) return;
    const code = card.dataset.card;
    const list = data[laneOf(code)];
    const i = list.indexOf(code);
    const key = e.key;
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      const next = list[i + (key === 'ArrowDown' ? 1 : -1)];
      e.preventDefault();
      if (!next) return;
      if (e.shiftKey && !busy && !opt.readonly) { sel.add(code); sel.add(next); anchor = next; syncSelection(); }
      $(`[data-card="${next}"]`, board)?.focus();
    } else if ((key === 'x' || key === 'X') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (opt.readonly) return;
      e.preventDefault();
      toggleCode(code, false);
    } else if ((key === 'a' || key === 'A') && (e.ctrlKey || e.metaKey)) {
      if (opt.readonly) return;
      e.preventDefault();
      if (busy) return;
      list.forEach((c) => sel.add(c));
      syncSelection();
    } else if (key === 'Enter') {
      e.preventDefault();
      noteOpen(code);
    } else if (key === 'ContextMenu' || (key === 'F10' && e.shiftKey)) {
      e.preventDefault();
      const r = card.getBoundingClientRect();
      cardMenu(code, { mode: 'point', x: r.left + 60, y: r.bottom - 4 }, card);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !e.defaultPrevented && !menu && !busy && sel.size) clearSel();
  });

  /* Review controls */
  function syncFrame() {
    const r = frame.getBoundingClientRect();
    document.documentElement.style.setProperty('--fx-left', `${r.left}px`);
    document.documentElement.style.setProperty('--fx-width', `${r.width}px`);
  }
  $('#panelToggle').addEventListener('click', (e) => {
    const body = $('#panelBody');
    const open = body.hidden;
    body.hidden = !open;
    e.currentTarget.setAttribute('aria-expanded', String(open));
  });
  $('#panelBody').addEventListener('change', (e) => {
    const { name, value, checked } = e.target;
    if (name === 'theme') document.documentElement.dataset.theme = value;
    if (name === 'width') { document.body.classList.toggle('phone', value === '390'); closeMenu(false); closeDialog(false); requestAnimationFrame(() => { syncFrame(); updateBar(); }); }
    if (name === 'readonly') { opt.readonly = checked; document.body.classList.toggle('readonly', checked); closeMenu(false); syncSelection(); }
    if (name === 'refuse') opt.refuse = checked;
    if (name === 'narrowBar') { opt.narrowBar = value; closeMenu(false); updateBar(); }
  });
  $('#copyChoices').addEventListener('click', async (e) => {
    const text = `Narrow bar: ${opt.narrowBar === 'a' ? '(a) As the Planning bar: Move to, Priority, More actions, Clear selection' : '(b) As the ticket wrote it: Move to, More actions, Clear selection'}`;
    try { await navigator.clipboard.writeText(text); } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    const b = e.currentTarget;
    b.textContent = 'Copied';
    setTimeout(() => { b.textContent = 'Copy choices'; }, 1500);
  });

  const reset = () => { clearInterval(busyTimer); busy = null; closeDialog(false); data = clone(SEED); sel.clear(); anchor = null; arrived = new Set(); refused = new Set(); };
  const three = () => { reset(); ['INK-0007', 'INK-0014', 'INK-0016'].forEach((c) => sel.add(c)); anchor = 'INK-0016'; };
  $('#panelBody').addEventListener('click', (e) => {
    const b = e.target.closest('[data-scenario]');
    if (!b) return;
    closeMenu(false);
    hideToast();
    const s = b.dataset.scenario;
    if (opt.readonly) { toast('Turn Read-only off to try a selection', { kind: 'note' }); return; }
    if (s === 'none') { reset(); render(); }
    else if (s === 'three') { three(); render(); }
    else if (s === 'one') { reset(); sel.add('INK-0016'); anchor = 'INK-0016'; render(); }
    else if (s === 'updating') { three(); busy = { done: 2, total: 3, verb: 'Updating' }; render(); }
    else if (s === 'archive' || s === 'delete') { three(); render(); openDialog(s, selected(), $('[data-bar="more"]', bar)); }
    else if (s === 'menu') {
      three();
      render();
      const c = $('[data-card="INK-0014"]', board);
      c.scrollIntoView({ block: 'center', inline: 'center' });
      const r = c.getBoundingClientRect();
      cardMenu('INK-0014', { mode: 'point', x: r.left + 60, y: r.top + 40 }, c);
    }
  });

  three();
  render();
  syncFrame();
})();
