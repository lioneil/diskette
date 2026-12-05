const EPICS = [
  { code: 'DEV-0017', title: 'Plan and track sprints on the web board', done: false },
  { code: 'DEV-0157', title: 'Run and manage boards for several projects', done: false },
  { code: 'DEV-0173', title: 'Go public with release builds', done: false },
  { code: 'DEV-0005', title: 'Wiki pages with links and search', done: true },
];
const PEOPLE = ['lioneil', 'ana', 'marco'];
const STATES = {
  closed: { host: 'board', open: false, query: '' },
  open: { host: 'board', open: true, query: '' },
  query: { host: 'board', open: true, query: 'pr' },
  none: { host: 'board', open: true, query: 'zzz' },
  drawer: { host: 'drawer', open: true, query: '' },
  'drawer-query': { host: 'drawer', open: true, query: 'ma' },
};
const CAPTIONS = {
  board: ['Epic filter on the Board', 'The Epic menu sits after Label, before the divider and the Sort control. At 1440 px it drops under its button.'],
  drawer: ['Assignee menu in the ticket drawer', 'The same search field on a second host: the drawer\'s Assignee field. Unassigned is the clearing row and stays under any query.'],
};
const $ = (s) => document.querySelector(s);
const frame = $('#frame'), menu = $('#menu'), scrim = $('#scrim'), drawer = $('#drawer');
const model = { rows: 'tick', ...STATES.closed, chosen: new Set(['DEV-0017']), assignee: 'lioneil' };
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const icon = (n, c = '') => `<svg class="i ${c}"><use href="#i-${n}" /></svg>`;
// A native checkbox that only shows the row's state: the row is the menuitemcheckbox.
const box = (on, mixed = false) => `<input type="checkbox" class="checkbox-input" inert aria-hidden="true" tabindex="-1"${on ? ' checked' : ''}${mixed ? ' data-indeterminate' : ''} />`;
const tick = (on) => `<span class="drop-menu-tick" aria-hidden="true">${on ? icon('check') : ''}</span>`;

function filterButton(label, { id, count = 0, active = false } = {}) {
  const badge = count ? `<span class="badge" data-color="primary">${count}</span>` : '';
  return `<button type="button" class="btn btn-small filter-popover-button${count ? ' is-active' : ''}" data-color="default" ${id ? `id="${id}"` : ''} aria-haspopup="menu" aria-expanded="${active}"><span class="row">${label}${badge}${icon('chevron-down')}</span></button>`;
}
function renderFilters() {
  const epicOpen = model.open && model.host === 'board';
  $('#filters').innerHTML = ['Type', 'Priority', 'Assignee', 'Label'].map((l) => filterButton(l)).join('')
    + filterButton('Epic', { id: 'epic-btn', count: model.chosen.size, active: epicOpen });
  $('#epic-btn').addEventListener('click', () => { set({ host: 'board', open: !(model.open && model.host === 'board') }); });
}
const searchField = (label) => `<div class="drop-menu-search"><div class="search-input">${icon('search')}<input class="search-input-field" type="text" aria-label="${label}" placeholder="${label}" autocomplete="off" value="${esc(model.query)}" /><button type="button" class="btn btn-icon btn-x-small search-input-clear" data-color="default" title="Clear search" aria-label="Clear search" tabindex="-1">${icon('x', 's14')}</button></div></div>`;

function epicRow(e) {
  const on = model.chosen.has(e.code);
  return `<button type="button" class="drop-menu-item" tabindex="-1" role="menuitemcheckbox" aria-checked="${on}" data-code="${e.code}"><span class="drop-menu-row">${model.rows === 'box' ? `<span class="drop-menu-lead">${box(on)}</span>` : ''}<span class="drop-menu-lead"><span class="type-glyph${e.done ? ' type-glyph-disabled' : ''}">${icon('zap')}</span></span><span class="drop-menu-label"><span class="drop-menu-code">${e.code}</span><span class="drop-menu-label-text">${esc(e.title)}</span></span>${model.rows === 'box' ? '' : tick(on)}</span></button>`;
}
function list() {
  const q = model.query.trim().toLowerCase();
  if (model.host === 'board') {
    const rows = [...EPICS.filter((e) => !e.done), ...EPICS.filter((e) => e.done)].filter((e) => !q || `${e.code} ${e.title}`.toLowerCase().includes(q));
    const none = `<button type="button" class="drop-menu-item" tabindex="-1" role="menuitemcheckbox" aria-checked="${model.chosen.has('none')}" data-code="none"><span class="drop-menu-row">${model.rows === 'box' ? `<span class="drop-menu-lead">${box(model.chosen.has('none'))}</span>` : ''}<span class="drop-menu-lead"></span><span class="drop-menu-label"><span class="drop-menu-label-text">No epic</span></span>${model.rows === 'box' ? '' : tick(model.chosen.has('none'))}</span></button>`;
    // Select all acts on the epics the query leaves listed, and leaves No epic alone.
    const on = rows.filter((e) => model.chosen.has(e.code)).length;
    const all = rows.length > 0 && on === rows.length;
    const state = all ? 'true' : on ? 'mixed' : 'false';
    const bulk = rows.length ? `<button type="button" class="drop-menu-item drop-menu-select-all" tabindex="-1" role="menuitemcheckbox" aria-checked="${state}" data-bulk="${all ? 'none' : 'all'}" data-codes="${rows.map((e) => e.code).join(' ')}"><span class="drop-menu-row"><span class="drop-menu-lead">${box(all, on > 0 && !all)}</span><span class="drop-menu-label"><span class="drop-menu-label-text">${all ? 'Deselect all' : 'Select all'}</span></span>${q ? `<span class="drop-menu-hint">${rows.length} ${rows.length === 1 ? 'match' : 'matches'}</span>` : ''}</span></button>` : '';
    return bulk + none + '<hr class="drop-menu-separator" role="separator" />' + (rows.length ? rows.map(epicRow).join('') : '<div class="drop-menu-item drop-menu-empty" role="presentation"><span class="drop-menu-row">No matches</span></div>');
  }
  const rows = PEOPLE.filter((p) => !q || p.includes(q));
  const row = (p) => `<button type="button" class="drop-menu-item" tabindex="-1" role="menuitemradio" aria-checked="${model.assignee === p}" data-person="${p}"><span class="drop-menu-row"><span class="drop-menu-lead"><span class="avatar">${p[0]}</span></span><span class="drop-menu-label"><span class="drop-menu-label-text">${p}</span></span>${tick(model.assignee === p)}</span></button>`;
  const un = `<button type="button" class="drop-menu-item" tabindex="-1" role="menuitemradio" aria-checked="${model.assignee === ''}" data-person=""><span class="drop-menu-row"><span class="drop-menu-lead">${icon('user', 's14')}</span><span class="drop-menu-label"><span class="drop-menu-label-text">Unassigned</span></span>${tick(model.assignee === '')}</span></button>`;
  return (rows.length ? rows.map(row).join('') : '<div class="drop-menu-item drop-menu-empty" role="presentation"><span class="drop-menu-row">No matches</span></div>') + '<hr class="drop-menu-separator" role="separator" />' + un;
}
function renderMenu(keepFocus) {
  const phone = frame.dataset.width === '390';
  const label = model.host === 'board' ? 'Search epics' : 'Search assignees';
  menu.hidden = !model.open;
  scrim.classList.toggle('on', model.open && phone);
  if (!model.open) return;
  menu.className = `drop-menu ${phone ? 'is-sheet' : 'is-floating'}`;
  menu.innerHTML = (phone ? '<span class="sheet-grabber"></span>' : '') + searchField(label)
    + `<div class="drop-menu-list" role="menu" aria-label="${model.host === 'board' ? 'Epic' : 'Assignee'}">${list()}</div>`;
  menu.querySelectorAll('[data-indeterminate]').forEach((c) => { c.indeterminate = true; });
  const sc = menu.querySelector('.search-input'); sc.toggleAttribute('data-filled', !!model.query);
  if (!phone) {
    const t = (model.host === 'board' ? $('#epic-btn') : $('#assignee-chip')).getBoundingClientRect();
    const f = frame.getBoundingClientRect();
    menu.style.left = Math.min(t.left - f.left, f.width - 350) + 'px';
    menu.style.top = (t.bottom - f.top + 4) + 'px';
  } else { menu.style.left = menu.style.top = ''; }
  const input = menu.querySelector('input');
  input.addEventListener('input', () => { model.query = input.value; const pos = input.selectionStart; renderMenu(true); const n = menu.querySelector('input'); n.setSelectionRange(pos, pos); });
  menu.querySelector('.search-input-clear').addEventListener('mousedown', (e) => e.preventDefault());
  menu.querySelector('.search-input-clear').addEventListener('click', () => { model.query = ''; renderMenu(true); menu.querySelector('input').focus(); });
  menu.querySelectorAll('[data-code]').forEach((b) => b.addEventListener('click', () => { const c = b.dataset.code; model.chosen.has(c) ? model.chosen.delete(c) : model.chosen.add(c); renderFilters(); renderMenu(); menu.querySelector(`[data-code="${c}"]`)?.focus(); }));
  menu.querySelectorAll('[data-bulk]').forEach((b) => b.addEventListener('click', () => { const codes = b.dataset.codes.split(' '); for (const c of codes) b.dataset.bulk === 'all' ? model.chosen.add(c) : model.chosen.delete(c); renderFilters(); renderMenu(); menu.querySelector('[data-bulk]')?.focus(); }));
  menu.querySelectorAll('[data-person]').forEach((b) => b.addEventListener('click', () => { model.assignee = b.dataset.person; syncAssignee(); set({ open: false }); }));
  if (keepFocus) menu.querySelector('input').focus();
}
// The items the arrows move between: every row but the dim No matches row.
const items = () => [...menu.querySelectorAll('.drop-menu-item[tabindex]')];
// Down from the field goes to the first item, Up on the first item goes back to the field, Home and End go to the
// ends, Enter in the field picks the first match, Enter or Space on an item picks it, Tab closes the menu.
function menuKeys(e) {
  const input = menu.querySelector('input');
  const list = items();
  const at = list.indexOf(document.activeElement);
  const onField = document.activeElement === input;
  if (e.key === 'ArrowDown') { e.preventDefault(); (onField ? list[0] : list[Math.min(at + 1, list.length - 1)])?.focus(); }
  else if (e.key === 'ArrowUp') { if (onField) return; e.preventDefault(); at <= 0 ? input.focus() : list[at - 1].focus(); }
  else if ((e.key === 'Home' || e.key === 'End') && !onField) { e.preventDefault(); (e.key === 'Home' ? list[0] : list[list.length - 1])?.focus(); }
  else if (e.key === 'Enter' && onField) { e.preventDefault(); const first = list.find((b) => !b.dataset.bulk && b.dataset.code !== 'none' && b.dataset.person !== ''); first?.click(); }
  else if (e.key === 'Tab') { set({ open: false }); }
}
// Where focus goes when the menu closes: back to the button that opened it.
const trigger = () => (model.host === 'board' ? $('#epic-btn') : $('#assignee-chip'));
function syncAssignee() {
  $('#assignee-name').textContent = model.assignee || 'Unassigned';
  $('#assignee-avatar').textContent = model.assignee ? model.assignee[0] : '?';
}
function set(patch) {
  const wasOpen = model.open;
  Object.assign(model, patch);
  if (patch.open && !('query' in patch)) model.query = '';
  if (!model.open) model.query = '';
  const [t, c] = CAPTIONS[model.host];
  $('#title').textContent = t; $('#caption').textContent = c;
  drawer.hidden = model.host !== 'drawer';
  $('#assignee-chip').setAttribute('aria-expanded', model.open && model.host === 'drawer');
  renderFilters(); renderMenu(model.open && !wasOpen && patch.focusTrigger !== false);
  if (!model.open && wasOpen && patch.focusTrigger !== false) trigger()?.focus();
}
$('#assignee-chip').addEventListener('click', () => set({ host: 'drawer', open: !(model.open && model.host === 'drawer') }));
menu.addEventListener('keydown', menuKeys);
scrim.addEventListener('click', () => set({ open: false }));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && model.open) { e.preventDefault(); set({ open: false }); } });
document.addEventListener('mousedown', (e) => { if (model.open && frame.dataset.width === '1440' && !menu.contains(e.target) && !e.target.closest('#epic-btn, #assignee-chip')) set({ open: false, focusTrigger: false }); });

function setState(name) { set({ ...STATES[name], query: STATES[name].query, focusTrigger: false }); }
function setWidth(v) { frame.dataset.width = v; renderMenu(); }
document.querySelectorAll('input[name=width]').forEach((r) => r.addEventListener('change', () => setWidth(r.value)));
document.querySelectorAll('input[name=rows]').forEach((r) => r.addEventListener('change', () => { model.rows = r.value; renderMenu(); }));
document.querySelectorAll('input[name=theme]').forEach((r) => r.addEventListener('change', () => { document.documentElement.dataset.theme = r.value; }));
document.querySelectorAll('input[name=state]').forEach((r) => r.addEventListener('change', () => setState(r.value)));
const params = new URLSearchParams(location.search);
if (params.get('rows')) model.rows = params.get('rows');
for (const n of ['theme', 'width', 'state', 'rows']) { const v = params.get(n); const r = v && document.querySelector(`input[name=${n}][value="${v}"]`); if (r) r.checked = true; }
if (params.get('theme')) document.documentElement.dataset.theme = params.get('theme');
if (params.get('width')) frame.dataset.width = params.get('width');
setState(params.get('state') || 'closed');
