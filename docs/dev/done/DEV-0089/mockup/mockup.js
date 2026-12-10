'use strict';
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const ic = (n, c = '') => `<svg class="i ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const tickets = (n) => (n === 1 ? '1 ticket' : `${n} tickets`);
  const points = (n) => (n === 1 ? '1 point' : `${n} points`);

  /* Data: code, type, title, labels, column, priority, assignee, points, done */
  const ROWS = [
    ['DRG-0001', 'task', 'Active open', ['web'], 'To do', 'medium', 'JD', 3, 0],
    ['DRG-0002', 'feature', 'Active in progress', ['web', 'planning'], 'In progress', 'high', 'AK', 5, 0],
    ['DRG-0003', 'bug', 'Active done', ['server'], 'Done', 'low', 'MR', 2, 1],
    ['DRG-0004', 'task', 'Next first', ['docs'], 'To do', 'medium', 'JD', 2, 0],
    ['DRG-0005', 'bug', 'Next last', ['web'], 'To do', 'trivial', '', 1, 0],
    ['DRG-0006', 'feature', 'Backlog three', ['web', 'a11y'], 'Backlog', 'medium', 'AK', 3, 0],
    ['DRG-0007', 'task', 'Backlog five', ['tooling'], 'Backlog', 'low', '', 5, 0],
    ['DRG-0008', 'bug', 'Backlog one', ['web'], 'Backlog', 'high', 'MR', 1, 0],
    ['DRG-0009', 'feature', 'Backlog eight', ['web', 'server', 'cli'], 'Backlog', 'medium', 'JD', 8, 0],
    ['DRG-0010', 'task', 'Backlog two', ['docs'], 'Backlog', 'low', '', 2, 0],
    ['DRG-0011', 'bug', 'Backlog four', ['server'], 'Backlog', 'high', 'AK', 4, 0],
  ];
  const T = {};
  ROWS.forEach(([code, type, title, labels, col, prio, who, pts, done]) => {
    T[code] = { code, type, title, labels, col, prio, who, pts, done: !!done };
  });
  const SEED = {
    s1: ['DRG-0001', 'DRG-0002', 'DRG-0003'],
    s2: ['DRG-0004', 'DRG-0005'],
    backlog: ['DRG-0006', 'DRG-0007', 'DRG-0008', 'DRG-0009', 'DRG-0010', 'DRG-0011'],
  };
  const GROUPS = [
    { id: 's1', code: 'SPRINT-0001', title: 'Now', state: 'active', dates: 'Dec 7 to Dec 13' },
    { id: 's2', code: 'SPRINT-0002', title: 'Next', state: 'planned', dates: 'Dec 14 to Dec 20' },
    { id: 'backlog', code: 'Backlog', title: 'Backlog', state: 'backlog' },
  ];
  const DOT = { 'In progress': 'var(--accent)', 'To do': 'var(--secondary)', Review: 'var(--warning)', Done: 'var(--success)', Backlog: 'var(--secondary)' };
  const SELECTED = ['DRG-0002', 'DRG-0006', 'DRG-0008'];
  const THEMES = [['light', 'Imago Light', 'IL'], ['dark', 'Imago Dark', 'ID'], ['retro-light', 'Retro Light', 'RL'], ['retro-dark', 'Retro Dark', 'RD']];

  const sumPts = (codes) => codes.reduce((n, c) => n + T[c].pts, 0);
  const tallyOf = (codes) => `${tickets(codes.length)}, ${points(sumPts(codes))}`;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const place = (groups, codes, to, index) => {
    const g = clone(groups);
    for (const id of Object.keys(g)) g[id] = g[id].filter((c) => !codes.includes(c));
    g[to].splice(index, 0, ...codes);
    return g;
  };

  /* The scenarios: what the page shows */
  const scenarios = () => {
    const seed = clone(SEED);
    const base = { groups: seed, selected: SELECTED, faded: [], lifted: null, line: null, would: null, focus: null, refused: null, toast: null };
    return {
      selected: base,
      dragging3: {
        ...base,
        faded: SELECTED,
        lifted: { code: 'DRG-0008', count: 3 },
        line: { group: 's2', after: 'DRG-0004' },
        would: place(seed, SELECTED, 's2', 1),
      },
      dropped: {
        ...base,
        groups: place(seed, SELECTED, 's2', 1),
        focus: 'DRG-0008',
        toast: { text: 'Moved 3 tickets to SPRINT-0002, now 12 points' },
      },
      dragging1: {
        ...base,
        faded: ['DRG-0009'],
        lifted: { code: 'DRG-0009', count: 0 },
        line: { group: 's2', after: 'DRG-0004' },
        would: place(seed, ['DRG-0009'], 's2', 1),
      },
      refused: {
        ...base,
        groups: (() => {
          const g = place(seed, SELECTED, 's2', 1);
          g.s2 = g.s2.filter((c) => c !== 'DRG-0006');
          g.backlog.unshift('DRG-0006');
          return g;
        })(),
        focus: 'DRG-0008',
        refused: 'DRG-0006',
        toast: { text: 'Moved 2 of 3 tickets. DRG-0006 changed elsewhere.', kind: 'warning' },
      },
    };
  };

  let current = 'selected';
  let badgeColor = 'primary';
  const frame = $('#frame');
  const groupsEl = $('#groups');
  const barWrap = $('#barWrap');
  const toastEl = $('#toast');

  const partsOf = (list) => ({ open: list.filter((c) => !T[c].done), done: list.filter((c) => T[c].done) });

  /* Rendering */
  const rowHtml = (code, st, opts = {}) => {
    const t = T[code];
    const labels = t.labels.slice(0, 3).map((l) => `<span class="chip">${l}</span>`).join('');
    const sel = st.selected.includes(code);
    const cls = ['planning-row', sel && !opts.lifted ? 'is-selected' : '', t.done ? 'is-done' : '', st.faded.includes(code) && !opts.lifted ? 'planning-row-faded' : '', st.refused === code ? 'row-refused-static' : ''].join(' ');
    const badge = opts.lifted && st.lifted.count > 1 ? `<span class="badge badge-solid row-count" data-color="${badgeColor}" aria-label="${st.lifted.count} tickets">${st.lifted.count}</span>` : '';
    return `<div class="${cls}" data-code="${code}">
      ${badge}
      <input type="checkbox" class="row-check" tabindex="-1" aria-label="Select ${code}" ${sel && !opts.lifted ? 'checked' : ''} />
      <button type="button" class="row-button${st.focus === code && !opts.lifted ? ' is-focus' : ''}" tabindex="-1"><span class="row-grid handled">
        <span class="row-handle" aria-hidden="true">${ic('grip', 's16')}</span>
        <span class="row-glyph t-${t.type}">${ic('t-' + t.type, 's16')}</span>
        <span class="row-code">${code}</span>
        <span class="row-summary"><span class="row-title">${t.title}</span><span class="row-labels">${labels}</span></span>
        <span class="row-status"><span class="dot" style="background:${DOT[t.col]}"></span>${t.col}</span>
        <span class="row-priority tone-${t.prio}">${ic('p-' + t.prio, 's16')}</span>
        <span class="row-assignee">${t.who ? `<span class="avatar">${t.who}</span>` : '<span class="avatar nobody">?</span>'}</span>
        <span class="row-points"><span class="badge badge-soft">${t.pts}</span></span>
      </span></button>
      <span class="btn btn-icon row-more">${ic('dots', 's16')}</span>
    </div>`;
  };

  const groupHtml = (g, st) => {
    const list = st.groups[g.id];
    const p = partsOf(list);
    const shown = st.would ? st.would[g.id] : list;
    const would = !!st.would && tallyOf(shown) !== tallyOf(list);
    const tally = `<span${would ? ' class="group-would"' : ''}>${tallyOf(shown)}</span>`;
    let sub;
    if (g.state === 'active') sub = `<span class="badge badge-soft">${g.code}</span><span class="badge badge-primary-soft">Active</span><span>${g.dates}</span>${tally}`;
    else if (g.state === 'planned') sub = `<span class="badge badge-soft">${g.code}</span><span class="badge badge-soft">Planned</span><span>${g.dates}</span>${tally}`;
    else sub = tally;
    const li = (c) => `<li>${rowHtml(c, st)}</li>${st.line && st.line.after === c ? '<li class="planning-rows-line" aria-hidden="true"></li>' : ''}`;
    const rows = list.length
      ? p.open.map(li).join('') + (p.done.length && g.state !== 'backlog' ? `<li class="done-split" aria-hidden="true">Done &middot; ${p.done.length}</li>` : '') + p.done.map(li).join('')
      : '<li class="rows-empty">No tickets. Drag tickets here.</li>';
    return `<li><article class="card${g.state === 'active' ? ' active' : ''}" data-group="${g.id}">
      <div class="group-header"><span class="btn btn-icon">${ic('chevron-down', 's16')}</span>
        <div class="group-titles"><h2 class="group-title">${g.title}</h2><div class="group-sub">${sub}</div></div></div>
      <ul class="rows" aria-label="${g.title} tickets">${rows}</ul></article></li>`;
  };

  function render() {
    const st = scenarios()[current];
    groupsEl.innerHTML = GROUPS.map((g) => groupHtml(g, st)).join('');
    $$('.lifted-holder, .pointer', frame).forEach((e) => e.remove());
    document.body.classList.add('has-selection', 'has-bar');
    barWrap.dataset.open = 'true';
    $('#barCount').textContent = `${st.selected.length} selected · ${points(sumPts(st.selected))}`;
    if (st.toast) {
      toastEl.className = 'toast' + (st.toast.kind ? ` is-${st.toast.kind}` : '');
      toastEl.innerHTML = `<span class="toast-icon">${ic(st.toast.kind === 'warning' ? 'triangle-alert' : 'check', 's16')}</span><span class="toast-text">${st.toast.text}</span>`;
      toastEl.hidden = false;
    } else toastEl.hidden = true;
    if (st.lifted) lift(st);
  }

  /* The lifted copy sits at the drop line, a little right and below, with the pointer on its left end */
  function lift(st) {
    const page = $('.page');
    const line = $('.planning-rows-line', groupsEl);
    const pr = page.getBoundingClientRect();
    const lr = line.getBoundingClientRect();
    const ul = line.closest('ul').getBoundingClientRect();
    const hold = document.createElement('ul');
    hold.className = 'planning-rows-lifted lifted-holder';
    hold.style.cssText = `list-style:none;margin:0;padding:0;left:${Math.round(ul.left - pr.left + 8 + 24)}px;top:${Math.round(lr.top - pr.top + 12)}px;width:${Math.round(ul.width - 16 - 40)}px`;
    hold.innerHTML = `<li data-planning-row>${rowHtml(st.lifted.code, st, { lifted: true })}</li>`;
    page.appendChild(hold);
    const ptr = document.createElement('div');
    ptr.className = 'pointer';
    ptr.innerHTML = ic('pointer', 's18');
    ptr.style.cssText = `left:${Math.round(ul.left - pr.left + 8 + 24 + 28)}px;top:${Math.round(lr.top - pr.top + 12 + 12)}px`;
    page.appendChild(ptr);
  }

  /* Contrast: read the real computed colors in each theme and composite them, as the browser paints them */
  const parse = (c) => {
    let m = c.match(/^rgba?\(([^)]+)\)/);
    if (m) { const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] }; }
    m = c.match(/^color\(srgb ([^)]+)\)/);
    if (m) { const p = m[1].split(/[\s/]+/).filter(Boolean).map(Number); return { r: p[0] * 255, g: p[1] * 255, b: p[2] * 255, a: p[3] === undefined ? 1 : p[3] }; }
    throw new Error(`Cannot read ${c}`);
  };
  const over = (c, base) => ({ r: c.r * c.a + base.r * (1 - c.a), g: c.g * c.a + base.g * (1 - c.a), b: c.b * c.a + base.b * (1 - c.a), a: 1 });
  const lum = (c) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const cs = (el, p) => getComputedStyle(el)[p];
  const textRatio = (rowEl, textEl) => {
    const chain = [];
    for (let e = textEl; e; e = e.parentElement) chain.unshift(e);
    const idx = chain.indexOf(rowEl);
    let back = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = 0; i < idx; i++) back = over(parse(cs(chain[i], 'backgroundColor')), back);
    let inside = back;
    for (let i = idx; i < chain.length; i++) inside = over(parse(cs(chain[i], 'backgroundColor')), inside);
    const alpha = parseFloat(cs(rowEl, 'opacity'));
    const mix = (c) => ({ r: c.r * alpha + back.r * (1 - alpha), g: c.g * alpha + back.g * (1 - alpha), b: c.b * alpha + back.b * (1 - alpha), a: 1 });
    return ratio(mix(over(parse(cs(textEl, 'color')), inside)), mix(inside));
  };
  const ROLES = [['title', '.row-title'], ['code', '.row-code'], ['status', '.row-status'], ['label', '.chip'], ['points', '.row-points .badge'], ['initials', '.avatar:not(.nobody)']];
  const floor2 = (x) => Math.floor(x * 100) / 100;

  function measure() {
    const root = document.documentElement;
    const was = { theme: root.dataset.theme, fade: document.body.dataset.fade };
    const probe = document.createElement('div');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'position:absolute;left:-10000px;top:0;width:900px';
    const st = { ...scenarios().selected, faded: ['DRG-0002', 'DRG-0004'], selected: ['DRG-0002'] };
    probe.innerHTML = `<div class="card"><ul class="rows"><li>${rowHtml('DRG-0002', st)}</li><li>${rowHtml('DRG-0004', st)}</li></ul></div><span class="badge badge-solid" data-color="primary">3</span><span class="badge badge-solid" data-color="info">3</span>`;
    document.body.appendChild(probe);
    const rows = $$('.planning-row', probe);
    const out = { fade: {}, badge: {} };
    for (const [theme] of THEMES) {
      root.dataset.theme = theme;
      for (const fade of ['a', 'b', 'today']) {
        document.body.dataset.fade = fade;
        let min = Infinity;
        let role = '';
        for (const row of rows) {
          for (const [name, sel] of ROLES) {
            const el = $(sel, row);
            if (!el) continue;
            const r = textRatio(row, el);
            if (r < min) { min = r; role = `${name}, ${row.classList.contains('is-selected') ? 'selected' : 'unselected'}`; }
          }
        }
        (out.fade[fade] ||= {})[theme] = { v: min, role };
      }
      for (const b of $$('.badge-solid', probe)) {
        const bg = over(parse(cs(b, 'backgroundColor')), { r: 255, g: 255, b: 255, a: 1 });
        (out.badge[b.dataset.color] ||= {})[theme] = { v: ratio(parse(cs(b, 'color')), bg) };
      }
    }
    probe.remove();
    root.dataset.theme = was.theme;
    document.body.dataset.fade = was.fade;
    return out;
  }

  let results = null;
  const cell = (r, theme) => `<td class="${r.v < 4.5 ? 'fail' : 'ok'}${document.documentElement.dataset.theme === theme ? ' is-current' : ''}" title="${r.role || ''}">${floor2(r.v).toFixed(2)}</td>`;
  const head = (cap) => `<caption>${cap}</caption><thead><tr><th></th>${THEMES.map(([t, , s]) => `<th class="${document.documentElement.dataset.theme === t ? 'is-current' : ''}" title="${THEMES.find((x) => x[0] === t)[1]}">${s}</th>`).join('')}</tr></thead>`;
  function printResults() {
    if (!results) results = measure();
    const rowsOf = (label, data) => `<tr><td>${label}</td>${THEMES.map(([t]) => cell(data[t], t)).join('')}</tr>`;
    $('#fadeTable').innerHTML = head('Faded row text, lowest ratio') + `<tbody>${rowsOf('(a) Dim text', results.fade.a)}${rowsOf('(b) Dashed outline', results.fade.b)}${rowsOf('Today, 0.4', results.fade.today)}</tbody>`;
    $('#badgeTable').innerHTML = head('Count badge, number on fill') + `<tbody>${rowsOf('Primary', results.badge.primary)}${rowsOf('Info', results.badge.info)}</tbody>`;
    const theme = document.documentElement.dataset.theme;
    const t = results.fade.today[theme];
    $('#todayNote').textContent = `Today's opacity 0.4 in this theme: ${floor2(t.v).toFixed(2)}:1 at its lowest (${t.role}), below 4.5.`;
  }
  window.mockupResults = () => results;

  /* Review controls */
  function syncFrame() {
    const r = frame.getBoundingClientRect();
    document.documentElement.style.setProperty('--fx-left', `${r.left}px`);
    document.documentElement.style.setProperty('--fx-width', `${r.width}px`);
  }
  let style = 'a';
  const applyFade = () => { document.body.dataset.fade = $('#panelBody [name="today"]').checked ? 'today' : style; };
  $('#panelToggle').addEventListener('click', (e) => {
    const body = $('#panelBody');
    const open = body.hidden;
    body.hidden = !open;
    e.currentTarget.setAttribute('aria-expanded', String(open));
  });
  $('#panelBody').addEventListener('change', (e) => {
    const { name, value } = e.target;
    if (name === 'theme') { document.documentElement.dataset.theme = value; printResults(); }
    if (name === 'fade') { style = value; applyFade(); }
    if (name === 'today') applyFade();
    if (name === 'badge') { badgeColor = value; render(); }
    if (name === 'width') { document.body.classList.toggle('phone', value === '390'); requestAnimationFrame(() => { syncFrame(); render(); }); }
  });
  $('#panelBody').addEventListener('click', (e) => {
    const b = e.target.closest('[data-scenario]');
    if (!b) return;
    current = b.dataset.scenario;
    render();
  });
  addEventListener('resize', () => { syncFrame(); render(); });

  render();
  syncFrame();
  printResults();
})();
