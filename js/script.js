// Kanban board UI logic. Depends on i18n.js (window.I18n_), board.js (window.Board) and history.js (window.History_).

// ---- i18n bootstrap: resolve the language, loading catalogs on demand ----
// German is bundled inline; other languages load dynamically via <script>.
// Until a catalog loads, t() falls back to German — the UI never breaks.
const t = (key, args) => I18n_.t(key, args);

// Translate all statically declared elements (index.html, data-i18n-* attributes).
function applyI18n(root = document) {
  root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); });
  root.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  root.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });
}

// Language dropdown: native labels; a change persists, retranslates the static
// markup and re-renders all dynamic text (filters, stats, cards) in one pass.
const langSelect = document.getElementById('lang-select');
function renderLangSelect() {
  langSelect.innerHTML = '';
  I18n_.LANGUAGES.forEach(l => langSelect.add(new Option(l.label, l.code, false, l.code === I18n_.getLang())));
}

langSelect.addEventListener('change', () => {
  const code = langSelect.value;
  I18n_.persistLang(code, localStorage);
  // setLang returns a Promise that resolves once the catalog is available
  // (either already loaded or freshly fetched). Re-render after it resolves.
  I18n_.setLang(code).then(() => {
    document.documentElement.lang = I18n_.getLang();
    applyI18n();
    renderLangSelect();
    renderFilterOptions();
    render();
  });
});

const LEGACY_KEY = 'kanban-board:v1';
const META_KEY = 'kanban-meta:v1';
const scriptBoardKey = id => 'kanban-board:v1:' + id;

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {
    if (e.name === 'QuotaExceededError') {
      alert(t('alert-storage-quota'));
    }
    console.warn('localStorage write failed:', e.message);
  }
}
function remove(key) {
  try { localStorage.removeItem(key); } catch (e) { /* storage unavailable */ }
}

// ---- Deep links: index.html?detail-id=c42 opens that card's detail dialog directly ----

// Read the linked card id from the query string, falling back to the hash
// (the hash is used automatically when the browser blocks query rewrites, e.g. under file://).
function detailParam() {
  const q = new URLSearchParams(location.search).get('detail-id');
  if (q) return q;
  const h = (location.hash.match(/detail-id=([^&]+)/) || [])[1];
  return h ? decodeURIComponent(h) : null;
}

// Set (id truthy) or remove (id null) the detail-id link parameter without reloading.
function setDetailParam(id) {
  try {
    const p = new URLSearchParams(location.search);
    if (id) p.set('detail-id', id); else p.delete('detail-id');
    const qs = p.toString();
    window.history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
  } catch (e) {
    // file:// may block query rewriting; fall back to the hash and log loudly instead of failing silently.
    console.warn(t('console-query-blocked', e.message));
    location.hash = id ? '#detail-id=' + encodeURIComponent(id) : '';
  }
}

// First run with multi-board storage: adopt the old single board as "My Board".
function loadMeta() {
  const m = read(META_KEY);
  if (Board.isValidMeta(m)) return m;
  const meta = Board.createMeta();
  const legacy = read(LEGACY_KEY);
  if (Board.isValid(legacy)) write(scriptBoardKey('b1'), legacy);
  write(META_KEY, meta);
  return meta;
}

function loadBoard(id) {
  const s = read(scriptBoardKey(id));
  // migrateColumnTitles updates column titles to current definitions (e.g. "Doing" → "Planning").
  // symmetrizeLinks migrates legacy one-sided links on first load; both are idempotent afterwards.
  return Board.isValid(s) ? Board.symmetrizeLinks(Board.migrateColumnTitles(s)) : Board.createBoard();
}

let meta = loadMeta();
let history = History_.create(loadBoard(meta.activeId));
let state = history.present;

// Every edit goes through here so it lands in the undo history.
// normalizeColumnOrder keeps the REAL cardIds arrays canonically sorted
// (dated first, oldest on top, manual order within equal dates), so the
// drag & drop indexes computed from the sorted display always match the
// data model. Idempotent: returns the same object when already canonical.
// `structural` is false for edits that don't affect column order or due
// dates (title, description, tags, affects, priority, links) — skipping
// the sort avoids O(N log N) work on every keystroke-driven render.
function update(next, structural = true) {
  if (structural) next = Board.normalizeColumnOrder(next);
  if (next === state) return;
  setHistory(History_.push(history, next));
}

function setHistory(h) {
  if (h === history) return;
  history = h;
  state = h.present;
  write(scriptBoardKey(meta.activeId), state);
  render();
}

function setMeta(next) {
  meta = next;
  write(META_KEY, meta);
}

// Undo history is per session and per board; switching boards starts a fresh one.
function switchBoard(id) {
  setMeta({ ...meta, activeId: id });
  history = History_.create(loadBoard(id));
  state = history.present;
  render();
  selected.clear();
}

// Auto-promotion sweep: on opening (or switching to) a board,
// 1. every todo card that has a due date moves to Doing (todo cards are undated)
// 2. every waiting/todo card whose due date is today or older moves to Doing
//    with due reset to today.
// Deliberately run through update() AFTER history init, so the whole sweep is a
// single entry in the undo history — one Ctrl+Z reverts it if the automatism
// was overly eager. No-op (state unchanged, nothing pushed) when no card qualifies.
function autoPromote() {
  let next = Board.promoteDatedTodoCards(state);
  next = Board.reviveDueCards(next, Board.isoDate(new Date()));
  if (next !== state) update(next);
}

const boardEl = document.getElementById('board');

// ---- Rendering ----

function render() {
  renderToolbar();
  renderFilterOptions();
  // Drop selections pointing at cards that no longer exist on this board.
  selected = new Set([...selected].filter(sid => state.cards[sid]));
  if (view === 'stats') { renderStats(); drawRopes(); return; }
  const today = Board.isoDate(new Date());
  const DAY = 86400000;
  let filterDates = null;
  if (filter.due === 'overdue') filterDates = { before: today };
  else if (filter.due === 'today') filterDates = { from: today, to: today };
  else if (filter.due === 'week') filterDates = { from: today, to: Board.isoDate(new Date(Date.now() + 6 * DAY)) };
  else if (filter.due === 'none') filterDates = { none: true };
  // Extra checkbox: show cards with a due date of today or earlier.
  if (filter.dueUntilToday) filterDates = filterDates ? { ...filterDates, to: today } : { to: today };
  // Any active due-date filter also hides the cards of the last ("Done") column:
  // finished work is irrelevant when hunting overdue/today/undated items
  // (mirrors Board.isOverdue, which likewise ignores the done column).
  const hideDone = !!(filter.due || filter.dueUntilToday);
  const doneColIdx = state.columns.length - 1;
  const filtering = isFiltering();
  let shown = 0;
  const frag = document.createDocumentFragment();
  state.columns.forEach((col, colIdx) => {
    const section = document.createElement('section');
    section.className = 'column';
    section.dataset.col = col.id;

    const h2 = document.createElement('h2');
    const name = document.createElement('span');
    name.textContent = col.title;
    const count = document.createElement('span');
    count.className = 'count';
    count.textContent = col.wip ? col.cardIds.length + ' / ' + col.wip : col.cardIds.length;
    if (col.wip && col.cardIds.length > col.wip) {
      section.classList.add('over-wip');
      count.title = t('over-wip-title', col.wip);
      count.textContent += ' ⚠';
    }
    h2.append(name, count);
    section.appendChild(h2);

    const list = document.createElement('ul');
    list.className = 'cards';
    list.dataset.col = col.id;
    // Display sort: cards WITH a due date first (oldest on top), undated cards
    // keep their manual order beneath them. Stable sort preserves manual
    // ordering within both groups; drag & drop still rewrites the real
    // cardIds array, so position edits remain meaningful for undated cards.
    const visibleIds = [...col.cardIds].sort((a, b) => {
      const da = state.cards[a] ? state.cards[a].due || '' : '';
      const db = state.cards[b] ? state.cards[b].due || '' : '';
      if (da && db) return da < db ? -1 : da > db ? 1 : 0;   // both dated: oldest first
      if (da && !db) return -1;                              // dated before undated
      if (!da && db) return 1;
      return 0;                                              // both undated: manual order
    });
    // Pre-compute group sizes for the "doing" (Planning) column: count ALL
    // cards per due date (not just visible ones) so the WIP limit reflects
    // the true group size regardless of filtering. The "waiting" (On Hold)
    // column is also grouped by date but has no WIP limit, so no counts needed.
    const groupCounts = {};
    const plannedLimit = state.plannedWipLimit || 0;
    const groupByDate = col.id === 'doing' || col.id === 'waiting';
    if (col.id === 'doing') {
      col.cardIds.forEach(id => {
        const c = state.cards[id];
        if (c && c.due) groupCounts[c.due] = (groupCounts[c.due] || 0) + 1;
      });
    }
    let currentGroupDate = null;
    visibleIds.forEach(id => {
      if (hideDone && colIdx === doneColIdx) return;  // skip the whole "Done" column
      const m = Board.matchCard(state.cards[id], filter, filterDates);
      if (!m) return;
      shown++;
      const card = state.cards[id];
      // Group cards by due date in the "doing" (Planning) and "waiting" (On Hold)
      // columns: insert a date header whenever the due date changes between
      // consecutive cards. Only "doing" shows count vs WIP limit and red marking.
      if (groupByDate && card.due && currentGroupDate !== card.due) {
        currentGroupDate = card.due;
        const header = document.createElement('li');
        header.className = 'group-header';
        header.dataset.date = card.due;
        // Orange when the group's date is today.
        if (card.due === today) header.classList.add('group-header-blue');
        const span = document.createElement('strong');
        if (col.id === 'doing') {
          const count = groupCounts[card.due] || 0;
          // Red (via !important CSS) when over WIP limit.
          if (plannedLimit && count > plannedLimit) header.classList.add('group-header-over-wip');
          span.textContent = fmtDue(card.due) + (plannedLimit ? ' (' + count + '/' + plannedLimit + ')' : '');
        } else {
          span.textContent = fmtDue(card.due);
        }
        header.appendChild(span);
        list.appendChild(header);
      }
      list.appendChild(renderCard(card, colIdx, today, m.indices, filtering));
    });
    section.appendChild(list);

    if (colIdx === 1) {
      const form = document.createElement('form');
      form.className = 'add-form';
      form.innerHTML = '<input type="text" placeholder="' + t('add-input-placeholder')
        + '" aria-label="' + t('add-input-aria')
        + '" maxlength="200"><button type="submit">' + t('add-submit') + '</button>';
      form.addEventListener('submit', e => {
        e.preventDefault();
        const input = form.querySelector('input');
        const next = Board.addCard(state, input.value);
        update(next);
        input.value = '';
        input.focus();
      });
      section.appendChild(form);
    }
    frag.appendChild(section);
  });
  boardEl.innerHTML = '';
  boardEl.appendChild(frag);
  filterStatus.textContent = filtering ? t('filter-status', [shown, Object.keys(state.cards).length]) : '';
  filterClear.hidden = !filtering;
  renderSelectionStatus();
  drawRopes();
}

// Weekday display only; storage stays ISO: "2026-11-12" -> "Do, 12.11.2026".
// Abbreviations come from Intl in the ACTIVE language (cached per language);
// the static array is a fallback for environments without Intl.
const WD = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const wdFmtCache = { lang: null, fmt: null };
function weekdayShort(date) {
  const lang = I18n_.getLang();
  if (wdFmtCache.lang !== lang) {
    let fmt = null;
    try { fmt = new Intl.DateTimeFormat(lang, { weekday: 'short' }); } catch (e) { fmt = null; }
    wdFmtCache.lang = lang;
    wdFmtCache.fmt = fmt;
  }
  return wdFmtCache.fmt ? wdFmtCache.fmt.format(date).replace(/[.]$/, '') : WD[date.getDay()];
}
function fmtDue(iso) {
  const d = new Date(iso + 'T00:00:00');           // local midnight, avoids UTC shift
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return weekdayShort(d) + ', ' + dd + '.' + mm + '.' + d.getFullYear();
}

// Inverse of fmtDue for the detail form: ISO (YYYY-MM-DD) → display format DD.MM.YYYY.
function fmtDueForm(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return '';
  return iso.slice(8, 10) + '.' + iso.slice(5, 7) + '.' + iso.slice(0, 4);
}

// Parse the detail form's due input: accepts DD.MM.YYYY (primary) or a plain
// ISO string YYYY-MM-DD (typed or autofilled). Returns '' when unparseable,
// so updateCard()'s regex guard converts it to "no date" — same safety net as before.
function parseDueForm(raw) {
  const s = String(raw || '').trim();
  let m = s.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (m) return m[3] + '-' + m[2] + '-' + m[1];
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return s;
  return '';
}

// Timestamp for change-log entries: "14.11.2026 20:45".
function fmtTs(ts) {
  const d = new Date(ts);
  const p = n => String(n).padStart(2, '0');
  return p(d.getDate()) + '.' + p(d.getMonth() + 1) + '.' + d.getFullYear() + ' '
    + p(d.getHours()) + ':' + p(d.getMinutes());
}

function renderCard(card, colIdx, today, hits = [], filtering = false) {
  const id = card.id;
  const li = document.createElement('li');
  li.className = 'card';
  if (card.priority && card.priority !== 'none') li.classList.add('prio-' + card.priority);
  if (Board.isOverdue(state, id, today)) li.classList.add('overdue');
  else if (card.due && card.due === today) li.classList.add('due-today');
  li.dataset.id = id;
  li.draggable = true; // safe while filtered: the drop handler maps visible anchors to real positions
  if (selected.has(id)) li.classList.add('selected');
  // Multi-select checkbox; click must not open the detail dialog.
  // Events are handled via delegation on boardEl — no per-card listeners.
  const tick = document.createElement('input');
  tick.type = 'checkbox';
  tick.className = 'card-select';
  tick.checked = selected.has(id);
  tick.title = t('card-select-title');
  tick.setAttribute('aria-label', t('card-select-aria', id));
  li.appendChild(tick);
  const body = document.createElement('button');
  body.type = 'button';
  body.className = 'card-body';
  body.title = t('open-details');

  const head = document.createElement('span');
  head.className = 'card-head';
  const idBadge = document.createElement('span');
  idBadge.className = 'card-id';
  idBadge.textContent = '[' + card.id + '] - ';
  const title = document.createElement('span');
  title.className = 'title';
  highlight(title, card.title, hits);
  head.append(idBadge, title);
  body.appendChild(head);

  const meta = document.createElement('span');
  meta.className = 'meta';

  if (card.due) {
    const due = document.createElement('span');
    due.className = 'due';
    const prefix = li.classList.contains('overdue') || li.classList.contains('due-today') ? '>> · ' : '>> ';
    due.textContent = prefix + fmtDue(card.due);
    meta.appendChild(due);
  }
  if (card.description) {
    const d = document.createElement('span');
    d.className = 'has-desc';
    d.textContent = ' | [☰] ';
    d.title = t('has-desc-title');
    meta.appendChild(d);
  }
  if ((card.tags || []).length) {
    const tagLine = document.createElement('span');
    tagLine.className = 'chips tags-line';
    (card.tags || []).forEach(tg => {
      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = '#' + tg;
      tagLine.appendChild(tag);
    });
    meta.appendChild(tagLine);
  }
  if ((card.affects || []).length) {
    const affLine = document.createElement('span');
    affLine.className = 'chips affects-line';
    (card.affects || []).forEach(a => {
      const aff = document.createElement('span');
      aff.className = 'affect';
      aff.textContent = '@' + a;
      affLine.appendChild(aff);
    });
    meta.appendChild(affLine);
  }
  if ((card.links || []).length) {
    const links = document.createElement('span');
    links.className = 'chips links-line';
    (card.links || []).forEach(lid => {
      const lk = document.createElement('span');
      lk.className = 'card-link';
      lk.dataset.linked = lid;
      lk.textContent = '🔗 ' + lid;
      lk.title = t('link-chip-title', lid);
      links.appendChild(lk);
    });
    meta.appendChild(links);
  }
  if (meta.childNodes.length) body.appendChild(meta);
  li.appendChild(body);

  const actions = document.createElement('div');
  actions.className = 'actions';
  actions.append(
    actionButton('←', t('move-left'), 'left', colIdx === 0),
    actionButton('→', t('move-right'), 'right', colIdx === state.columns.length - 1),
    actionButton('✕', t('delete'), 'delete', false),
  );
  li.appendChild(actions);
  return li;
}

// Action button without a per-element click listener — handled via delegation.
function actionButton(label, title, action, disabled) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  b.title = title;
  b.setAttribute('aria-label', title);
  b.dataset.action = action;
  b.disabled = disabled;
  return b;
}

// Fill `el` with `text`, wrapping the characters at `hits` (string indices) in <mark>.
function highlight(el, text, hits) {
  const set = new Set(hits);
  const parts = [];
  let run = [], marked = false;
  const flush = () => {
    if (!run.length) return;
    const text = run.join('');
    if (marked) { const m = document.createElement('mark'); m.textContent = text; el.appendChild(m); }
    else el.appendChild(document.createTextNode(text));
    run = [];
  };
  for (let i = 0; i < text.length; i++) {
    if (set.has(i) !== marked) { flush(); marked = !marked; }
    run.push(text[i]);
  }
  flush();
}

// ---- Toolbar: board switcher + undo/redo ----

const boardSelect = document.getElementById('board-select');
const undoBtn = document.getElementById('undo');
const redoBtn = document.getElementById('redo');

function renderToolbar() {
  boardSelect.innerHTML = '';
  meta.boards.forEach(b => boardSelect.add(new Option(b.name, b.id, false, b.id === meta.activeId)));
  document.getElementById('board-delete').disabled = meta.boards.length === 1;
  undoBtn.disabled = !history.past.length;
  redoBtn.disabled = !history.future.length;
  document.title = boardName() + ' · ' + t('Kanban Board');
}

function boardName() {
  const b = meta.boards.find(b => b.id === meta.activeId);
  return b ? b.name : t('Kanban Board');
}

boardSelect.addEventListener('change', () => { switchBoard(boardSelect.value); autoPromote(); });
document.getElementById('board-new').addEventListener('click', () => {
  const name = prompt(t('prompt-new-board'), t('prompt-default-new-board', meta.nextId));
  if (name === null) return;
  setMeta(Board.addBoard(meta, name));
  switchBoard(meta.activeId);
  autoPromote();
});
document.getElementById('board-rename').addEventListener('click', () => {
  const name = prompt(t('prompt-rename-board'), boardName());
  if (name === null) return;
  setMeta(Board.renameBoard(meta, meta.activeId, name));
  renderToolbar();
});
document.getElementById('board-delete').addEventListener('click', () => {
  if (meta.boards.length === 1 || !confirm(t('confirm-delete-board', boardName()))) return;
  const id = meta.activeId;
  setMeta(Board.removeBoard(meta, id));
  remove(scriptBoardKey(id));
  switchBoard(meta.activeId);
  autoPromote();
});

undoBtn.addEventListener('click', () => setHistory(History_.undo(history)));
redoBtn.addEventListener('click', () => setHistory(History_.redo(history)));

// ---- Keyboard shortcuts (single consolidated listener) ----

document.addEventListener('keydown', e => {
  const inField = !!(e.target.closest && e.target.closest('input, textarea, select'));
  const dlgOpen = !!document.querySelector('dialog[open]');

  if (e.ctrlKey || e.metaKey) {
    if (dlgOpen || inField) return; // keep native text undo in fields
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); setHistory(History_.undo(history)); }
    else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); setHistory(History_.redo(history)); }
    else if (k === 's') { e.preventDefault(); document.getElementById('export').click(); }
    return;
  }

  // Escape in the search field clears the query (must run before the inField guard).
  if (e.key === 'Escape' && e.target === searchEl && searchEl.value) {
    searchEl.value = '';
    setFilter({ query: '' });
    return;
  }

  if (e.altKey || dlgOpen || inField) return;
  if (e.key === '/' && view === 'board') {
    e.preventDefault();
    searchEl.focus();
  } else if (e.key === 'Escape' && selected.size) {
    selected.clear();
    render();
  } else if (e.key === '?') {
    e.preventDefault();
    shortcutsDlg.showModal();
  } else if (e.key === 's' || e.key === 'S') {
    e.preventDefault();
    viewBtn.click();
  } else if (e.key === 'n' || e.key === 'N') {
    e.preventDefault();
    if (view === 'stats') viewBtn.click();
    boardEl.querySelector('.add-form input').focus();
  }
});

// ---- Multi-select: ticked cards for a later "move to board" action ----
let selected = new Set(); // card ids, session-only; cleared on board switch

const moveSelect = document.getElementById('move-target');
const moveBtn = document.getElementById('move-to-board');
const selectionClearBtn = document.getElementById('selection-clear');

function renderSelectionStatus() {
  const n = selected.size;
  document.getElementById('selection-status').textContent = n ? t('selection-status', n) : '';
  selectionClearBtn.hidden = !n;
  moveBtn.hidden = moveSelect.hidden = !n;
  // Targets: every board except the current one, plus "create a new one".
  moveSelect.innerHTML = '';
  meta.boards.filter(b => b.id !== meta.activeId).forEach(b => moveSelect.add(new Option(b.name, b.id)));
  moveSelect.add(new Option(t('move-new-board'), '__new__'));
}

// Clear the multi-selection (button and Escape key use the same path).
selectionClearBtn.addEventListener('click', () => {
  selected.clear();
  render();
});

// Filesystem mutations: the move rewrites BOTH boards in storage. It deliberately
// bypasses the undo history (a cross-board undo would resurrect duplicates).
// Undo history is therefore reset to the post-move source state.
moveBtn.addEventListener('click', () => {
  if (!selected.size) return;
  const choice = moveSelect.value;
  let targetId = choice, targetName, target;
  if (choice === '__new__') {
    const name = prompt(t('prompt-move-new-board'), t('prompt-default-new-board', meta.nextId));
    if (name === null) return;
    const newMeta = Board.addBoard(meta, name);
    targetId = newMeta.activeId;
    targetName = newMeta.boards.find(b => b.id === targetId).name;
    if (!confirm(t('confirm-move-new-board', [selected.size, targetName]))) return;
    setMeta({ ...newMeta, activeId: meta.activeId });   // create it, but stay on the current board
    target = Board.createBoard();
  } else if (choice) {
    targetName = meta.boards.find(b => b.id === choice).name;
    if (!confirm(t('confirm-move-board', [selected.size, targetName]))) return;
    target = loadBoard(choice);
  } else {
    alert(t('alert-pick-target'));
    return;
  }
  const res = Board.moveCards(state, target, [...selected]);
  if (!res) return;
  write(scriptBoardKey(targetId), res.target);
  write(scriptBoardKey(meta.activeId), res.source);
  history = History_.create(res.source);   // fresh history: no phantom-undo across boards
  state = res.source;
  selected.clear();
  render();
});

// ---- Theme toggle (manual light/dark override, persisted) ----
// data-theme on <html> wins over prefers-color-scheme; absence = follow the system.
const THEME_KEY = 'tagwerk-theme';

function applyTheme(pref) {
  if (pref === 'dark' || pref === 'light') document.documentElement.dataset.theme = pref;
  else delete document.documentElement.dataset.theme;
}

applyTheme(read(THEME_KEY));

document.getElementById('theme-toggle').addEventListener('click', () => {
  const cur = document.documentElement.dataset.theme ||
    (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const next = cur === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  write(THEME_KEY, next);
});

// ---- Search & filters (session-only, not part of undo history) ----

const searchEl = document.getElementById('search');
const tagEl = document.getElementById('filter-tag');
const affectEl = document.getElementById('filter-affect');
const prioEl = document.getElementById('filter-prio');
const filterClear = document.getElementById('filter-clear');
const filterStatus = document.getElementById('filter-status');
const dueEl = document.getElementById('filter-due');
const dueUntilTodayEl = document.getElementById('filter-due-until-today');
let filter = { query: '', tag: '', affects: '', priority: '', due: '', dueUntilToday: false };

function isFiltering() {
  return !!(filter.query.trim() || filter.tag || filter.affects || filter.priority || filter.due || filter.dueUntilToday);
}

let filterOptionsCache = '';
function renderFilterOptions() {
  const tags = Board.allTags(state);
  const affects = Board.allAffects(state);
  const cacheKey = tags.join('|') + '#' + affects.join('|') + '#' + I18n_.getLang();
  if (cacheKey === filterOptionsCache) return;
  filterOptionsCache = cacheKey;
  if (filter.tag && !tags.includes(filter.tag)) filter.tag = '';
  tagEl.innerHTML = '';
  tagEl.add(new Option(t('all-tags'), ''));
  tags.forEach(tg => tagEl.add(new Option('#' + tg, tg)));
  tagEl.value = filter.tag;
  if (filter.affects && !affects.includes(filter.affects)) filter.affects = '';
  affectEl.innerHTML = '';
  affectEl.add(new Option(t('all-affects'), ''));
  affects.forEach(a => affectEl.add(new Option('@' + a, a)));
  affectEl.value = filter.affects;
}

function setFilter(patch) {
  filter = { ...filter, ...patch };
  render();
}

searchEl.addEventListener('input', () => setFilter({ query: searchEl.value }));
tagEl.addEventListener('change', () => setFilter({ tag: tagEl.value }));
affectEl.addEventListener('change', () => setFilter({ affects: affectEl.value }));
prioEl.addEventListener('change', () => setFilter({ priority: prioEl.value }));
dueEl.addEventListener('change', () => setFilter({ due: dueEl.value }));
dueUntilTodayEl.addEventListener('change', () => setFilter({ dueUntilToday: dueUntilTodayEl.checked }));
filterClear.addEventListener('click', () => {
  searchEl.value = '';
  tagEl.value = '';
  prioEl.value = '';
  dueEl.value = '';
  affectEl.value = '';
  dueUntilTodayEl.checked = false;
  setFilter({ query: '', tag: '', affects: '', priority: '', due: '', dueUntilToday: false });
});

// ---- Import / export ----

// Export ALL boards at once as a single bundle file. The bundle reuses the
// per-board exportBoard() format for every entry, so each entry passes
// through importBoard()'s validation unchanged on the way back in.
const scriptBundleKind = 'kanban-bundle';
const scriptBundleVersion = 1;

function exportAllBoards() {
  return {
    kind: scriptBundleKind,
    version: scriptBundleVersion,
    exportedAt: new Date().toISOString(),
    boards: meta.boards.map(b => {
      const stored = read(scriptBoardKey(b.id));
      // Missing storage for a listed board is a data inconsistency; skip with a loud warning
      // instead of silently exporting an empty board.
      if (!stored) console.warn(t('console-export-missing', [b.name, b.id]));
      return Board.exportBoard(b.name, stored || Board.createBoard());
    }),
  };
}

// File name for backups: timestamped so consecutive exports never overwrite each other.
function backupFileName(d) {
  const pad = n => String(n).padStart(2, '0');
  return 'kanban-backup-'
    + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate())
    + '-' + pad(d.getHours()) + pad(d.getMinutes()) + '.json';
}

document.getElementById('export').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(exportAllBoards(), null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = backupFileName(new Date());
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

const importFile = document.getElementById('import-file');
document.getElementById('import').addEventListener('click', () => importFile.click());

// Import a single board entry (one exportBoard payload) as a NEW board.
// Returns the id of the created board, or null if the entry was invalid.
function importOneBoard(payload) {
  const result = Board.importBoard(typeof payload === 'string' ? payload : JSON.stringify(payload));
  if (!result) return null;
  setMeta(Board.addBoard(meta, result.name));
  write(scriptBoardKey(meta.activeId), result.state);
  return meta.activeId;
}

// Import detects the format: a bundle (kind marker) imports every board it
// contains; anything else falls back to the classic single-board path.
// Imports always become new boards, so nothing existing is ever overwritten.
// A corrupt entry is skipped with a console warning instead of aborting the
// whole import — one bad board must not sink the rest of the backup.
importFile.addEventListener('change', async () => {
  const file = importFile.files[0];
  importFile.value = '';
  if (!file) return;
  let parsed;
  try {
    parsed = JSON.parse(await file.text());
  } catch (e) {
    alert(t('alert-invalid-json'));
    return;
  }

  if (parsed && parsed.kind === scriptBundleKind && Array.isArray(parsed.boards)) {
    const ok = [], failed = [];
    for (const entry of parsed.boards) {
      const id = importOneBoard(entry);
      if (id) ok.push(id); else failed.push(entry && entry.name ? entry.name : '(unknown)');
    }
    if (failed.length) console.warn(t('console-import-skipped', failed.join(', ')));
    if (!ok.length) { alert(t('alert-no-valid-boards')); return; }
    alert(t('alert-imported', [ok.length, failed.length ? t('alert-import-skipped', failed.length) : '']));
    switchBoard(ok[ok.length - 1]);
    autoPromote();
    return;
  }

  // Classic single-board export.
  const id = importOneBoard(parsed);
  if (!id) { alert(t('alert-not-a-board')); return; }
  switchBoard(id);
  autoPromote();
});

// ---- Single-key shortcuts help ----

const shortcutsDlg = document.getElementById('shortcuts');
document.getElementById('help').addEventListener('click', () => shortcutsDlg.showModal());
shortcutsDlg.addEventListener('click', e => { if (e.target === shortcutsDlg) shortcutsDlg.close(); });

// ---- Stats view ----

const statsEl = document.getElementById('stats');
const viewBtn = document.getElementById('view-toggle');
const filtersEl = document.getElementById('filters');
let view = 'board';

viewBtn.addEventListener('click', () => {
  view = view === 'board' ? 'stats' : 'board';
  viewBtn.setAttribute('aria-pressed', view === 'stats');
  viewBtn.textContent = view === 'stats' ? t('view-toggle-board') : t('view-toggle-stats');
  boardEl.hidden = filtersEl.hidden = view === 'stats';
  statsEl.hidden = view !== 'stats';
  render();
});

const SVG_NS = 'http://www.w3.org/2000/svg';
function svg(tag, attrs, text) {
  const el = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
  if (text !== undefined) el.textContent = text;
  return el;
}

// Vertical bar per column; a dashed line marks the column's WIP limit.
function barChart(columns) {
  const W = 360, H = 200, pad = 28, bw = 60;
  const max = Math.max(1, ...columns.map(c => Math.max(c.count, c.wip)));
  const gap = (W - pad * 2 - bw * columns.length) / Math.max(1, columns.length - 1);
  const y = n => H - pad - (n / max) * (H - pad * 2);
  const chart = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img',
    'aria-label': columns.map(c => c.title + ': ' + c.count).join(', ') });
  chart.appendChild(svg('line', { x1: pad, x2: W - pad, y1: H - pad, y2: H - pad, class: 'axis' }));
  columns.forEach((c, i) => {
    const x = pad + i * (bw + gap);
    chart.appendChild(svg('rect', { x, y: y(c.count), width: bw, height: H - pad - y(c.count), rx: 4, class: 'bar' + (c.over ? ' over' : '') }));
    chart.appendChild(svg('text', { x: x + bw / 2, y: y(c.count) - 6, class: 'val' }, c.count));
    chart.appendChild(svg('text', { x: x + bw / 2, y: H - pad + 16, class: 'lbl' }, c.title));
    if (c.wip) chart.appendChild(svg('line', { x1: x - 6, x2: x + bw + 6, y1: y(c.wip), y2: y(c.wip), class: 'wip' }));
  });
  return chart;
}

function tile(label, value, warn) {
  const d = document.createElement('div');
  d.className = 'tile' + (warn ? ' warn' : '');
  const v = document.createElement('strong');
  v.textContent = value;
  const l = document.createElement('span');
  l.textContent = label;
  d.append(v, l);
  return d;
}

let statsSubView = 'overview';
let objectColorMode = 'duration';   // 'duration' | 'tag' | 'affects'
let objectFilter = '';
let objectPositions = {};            // cardId -> {x, y} in graph coordinates
let refocusObjectFilter = false;     // restore focus to filter after re-render
let objectZoom = 1;                  // graph zoom level (1 = 100%)

const OBJECT_PALETTE = ['#4caf50', '#2196f3', '#ff9800', '#f44336', '#9c27b0', '#00bcd4', '#ff5722', '#607d8b'];
const OBJECT_W = 900, OBJECT_H = 600;

function renderStats() {
  const s = Board.boardStats(state);
  const today = Board.isoDate(new Date());
  const doneCol = state.columns[state.columns.length - 1];
  const todayCount = Object.keys(state.cards).filter(id =>
    state.cards[id].due === today && !doneCol.cardIds.includes(id)
  ).length;
  statsEl.innerHTML = '';
  statsEl.setAttribute('aria-label', t('stats-aria'));

  // ---- Sub-tab navigation ----
  const tabs = document.createElement('div');
  tabs.className = 'stats-tabs';
  ['overview', 'objects'].forEach(tab => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'stats-tab' + (statsSubView === tab ? ' active' : '');
    btn.textContent = t('stats-tab-' + tab);
    btn.addEventListener('click', () => { statsSubView = tab; renderStats(); });
    tabs.appendChild(btn);
  });
  statsEl.appendChild(tabs);

  if (statsSubView === 'objects') { renderObjectView(); return; }

  // ---- Overview (existing content) ----
  const tiles = document.createElement('div');
  tiles.className = 'tiles';
  tiles.append(
    tile(t('stat-total'), s.total),
    tile(t('stat-overdue'), s.overdue, s.overdue > 0),
    tile(t('stat-due-today'), todayCount, todayCount > 0),
    tile(t('stat-done'), s.donePct + '%'),
    tile(t('stat-high-priority'), s.byPriority.high),
  );

  const over = s.columns.filter(c => c.over);
  const warn = document.createElement('p');
  warn.className = 'wip-warning';
  warn.textContent = over.length ? t('stats-over-wip', over.map(c => `${c.title} (${c.count}/${c.wip})`).join(', ')) : '';

  const chartBox = document.createElement('div');
  chartBox.className = 'panel';
  chartBox.innerHTML = '<h2>' + t('stats-cards-per-column') + '</h2>';
  chartBox.appendChild(barChart(s.columns));

  const wipBox = document.createElement('div');
  wipBox.className = 'panel';
  wipBox.innerHTML = '<h2>' + t('stats-wip-limits') + '</h2><p class="muted">' + t('stats-wip-hint') + '</p>';
  s.columns.forEach(c => {
    const label = document.createElement('label');
    label.className = 'wip-row';
    label.textContent = c.title;
    const input = document.createElement('input');
    input.type = 'number';
    input.min = 0;
    input.max = 999;
    input.value = c.wip;
    input.addEventListener('change', () => update(Board.setWipLimit(state, c.id, input.value)));
    label.appendChild(input);
    wipBox.appendChild(label);
  });
  // Per-group WIP limit for the "doing" (Planned) column: applies to every
  // date group in that column. 0 = no limit.
  const plannedLabel = document.createElement('label');
  plannedLabel.className = 'wip-row';
  plannedLabel.textContent = t('stats-planned-group-wip');
  const plannedInput = document.createElement('input');
  plannedInput.type = 'number';
  plannedInput.min = 0;
  plannedInput.max = 999;
  plannedInput.value = state.plannedWipLimit || 0;
  plannedInput.addEventListener('change', () => update(Board.setPlannedWipLimit(state, plannedInput.value)));
  plannedLabel.appendChild(plannedInput);
  wipBox.appendChild(plannedLabel);

  statsEl.append(tiles, warn, chartBox, wipBox);
}

// ---- Object view: draggable rectangular cards with filter and color modes ----
// Cards show [id] – Title, #tags and @affects. Links are drawn as SVG lines
// between card centers. Cards can be dragged to reposition. Color mode:
// duration (age), tag (first tag's color), or affects (first affect's color).
function renderObjectView() {
  const allCards = Object.values(state.cards);

  // ---- Controls: filter + color mode ----
  const controls = document.createElement('div');
  controls.className = 'object-controls';

  const filterInput = document.createElement('input');
  filterInput.type = 'text';
  filterInput.className = 'object-filter';
  filterInput.placeholder = t('stats-objects-filter');
  filterInput.value = objectFilter;
  filterInput.addEventListener('input', () => {
    objectFilter = filterInput.value;
    refocusObjectFilter = true;
    renderStats();
  });
  controls.appendChild(filterInput);

  const colorLabel = document.createElement('span');
  colorLabel.textContent = t('stats-objects-color');
  controls.appendChild(colorLabel);

  const colorSelect = document.createElement('select');
  colorSelect.className = 'object-color-select';
  [['duration', 'stats-color-duration'], ['tag', 'stats-color-tag'], ['affects', 'stats-color-affects']]
    .forEach(([val, key]) => {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = t(key);
      if (objectColorMode === val) opt.selected = true;
      colorSelect.appendChild(opt);
    });
  colorSelect.addEventListener('change', () => { objectColorMode = colorSelect.value; renderStats(); });
  controls.appendChild(colorSelect);
  statsEl.appendChild(controls);

  // Restore focus to the filter input after re-render (e.g. after typing)
  if (refocusObjectFilter) {
    filterInput.focus();
    filterInput.setSelectionRange(filterInput.value.length, filterInput.value.length);
    refocusObjectFilter = false;
  }

  // ---- Filter cards ----
  const q = objectFilter.trim().toLowerCase();
  const cards = !q ? allCards : allCards.filter(c => {
    const hay = ('[ ' + c.id + '] ' + c.title + ' ' + (c.tags || []).join(' ') + ' ' + (c.affects || []).join(' ')).toLowerCase();
    return hay.includes(q);
  });

  if (!cards.length) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent = t('link-no-hits');
    statsEl.appendChild(empty);
    return;
  }

  // ---- Build color maps for tag/affects modes ----
  const tagColors = {}, affectColors = {};
  if (objectColorMode === 'tag') {
    const tags = [...new Set(cards.flatMap(c => c.tags || []))].sort();
    tags.forEach((tag, i) => { tagColors[tag] = OBJECT_PALETTE[i % OBJECT_PALETTE.length]; });
  } else if (objectColorMode === 'affects') {
    const affects = [...new Set(cards.flatMap(c => c.affects || []))].sort();
    affects.forEach((af, i) => { affectColors[af] = OBJECT_PALETTE[i % OBJECT_PALETTE.length]; });
  }

  function cardColor(card) {
    if (objectColorMode === 'tag') {
      const tag = (card.tags || [])[0];
      return tagColors[tag] || 'var(--panel)';
    }
    if (objectColorMode === 'affects') {
      const af = (card.affects || [])[0];
      return affectColors[af] || 'var(--panel)';
    }
    // duration
    const now = Date.now(), dayMs = 24 * 60 * 60 * 1000;
    const ageDays = (now - (card.created || now)) / dayMs;
    if (ageDays > 30) return '#f44336';
    if (ageDays > 7) return '#ff9800';
    return '#4caf50';
  }

  // ---- Initial layout: circle ----
  const visibleIds = new Set(cards.map(c => c.id));
  cards.forEach((card, i) => {
    if (!objectPositions[card.id]) {
      const angle = (i / cards.length) * 2 * Math.PI - Math.PI / 2;
      const radius = Math.min(OBJECT_W, OBJECT_H) / 2 - 100;
      objectPositions[card.id] = {
        x: OBJECT_W / 2 + radius * Math.cos(angle) - 90,
        y: OBJECT_H / 2 + radius * Math.sin(angle) - 40,
      };
    }
  });
  // Remove positions of cards no longer visible
  Object.keys(objectPositions).forEach(id => { if (!visibleIds.has(id)) delete objectPositions[id]; });

  // ---- Graph container (full width, zoomable) ----
  const graph = document.createElement('div');
  graph.className = 'object-graph';
  graph.style.height = OBJECT_H + 'px';

  // Inner wrapper for zoom scaling
  const graphInner = document.createElement('div');
  graphInner.className = 'object-graph-inner';
  graphInner.style.width = OBJECT_W + 'px';
  graphInner.style.height = OBJECT_H + 'px';
  graphInner.style.transform = 'scale(' + objectZoom + ')';
  graphInner.style.transformOrigin = 'top left';
  graph.appendChild(graphInner);

  // Scroll wheel zoom: scroll up = zoom in, scroll down = zoom out
  graph.addEventListener('wheel', e => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    objectZoom = Math.max(0.3, Math.min(3, objectZoom + delta));
    graphInner.style.transform = 'scale(' + objectZoom + ')';
  }, { passive: false });

  // SVG for link lines (behind cards)
  const svgEl = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svgEl.setAttribute('width', OBJECT_W);
  svgEl.setAttribute('height', OBJECT_H);
  svgEl.classList.add('object-links');
  graphInner.appendChild(svgEl);

  function drawLinks() {
    svgEl.innerHTML = '';
    const drawn = new Set();
    cards.forEach(card => {
      (card.links || []).forEach(linkId => {
        if (!visibleIds.has(linkId)) return;
        const key = [card.id, linkId].sort().join('|');
        if (drawn.has(key)) return;
        drawn.add(key);
        const p1 = objectPositions[card.id], p2 = objectPositions[linkId];
        if (!p1 || !p2) return;
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', p1.x + 90);
        line.setAttribute('y1', p1.y + 40);
        line.setAttribute('x2', p2.x + 90);
        line.setAttribute('y2', p2.y + 40);
        line.setAttribute('stroke', 'var(--border)');
        line.setAttribute('stroke-width', '1.5');
        svgEl.appendChild(line);
      });
    });
  }

  // ---- Card elements ----
  cards.forEach(card => {
    const pos = objectPositions[card.id];
    const el = document.createElement('div');
    el.className = 'object-card';
    el.style.left = pos.x + 'px';
    el.style.top = pos.y + 'px';
    el.style.borderLeftColor = cardColor(card);
    el.dataset.cardId = card.id;

    const title = document.createElement('div');
    title.className = 'object-card-title';
    title.textContent = '[' + card.id + '] ' + card.title;
    el.appendChild(title);

    const tags = (card.tags || []).map(tg => '#' + tg).join(' ');
    if (tags) {
      const tagEl = document.createElement('div');
      tagEl.className = 'object-card-tags';
      tagEl.textContent = tags;
      el.appendChild(tagEl);
    }

    const affects = (card.affects || []).map(af => '@' + af).join(' ');
    if (affects) {
      const afEl = document.createElement('div');
      afEl.className = 'object-card-affects';
      afEl.textContent = affects;
      el.appendChild(afEl);
    }

    // Click opens detail (but not after a drag)
    let dragged = false;
    el.addEventListener('click', () => { if (!dragged) openDetail(card.id); });

    // ---- Drag to reposition ----
    el.addEventListener('mousedown', e => {
      e.preventDefault();
      const startX = e.clientX, startY = e.clientY;
      const origX = pos.x, origY = pos.y;
      dragged = false;

      function onMove(ev) {
        const dx = ev.clientX - startX, dy = ev.clientY - startY;
        if (Math.abs(dx) + Math.abs(dy) > 3) dragged = true;
        pos.x = Math.max(0, Math.min(OBJECT_W - 180, origX + dx));
        pos.y = Math.max(0, Math.min(OBJECT_H - 80, origY + dy));
        el.style.left = pos.x + 'px';
        el.style.top = pos.y + 'px';
        drawLinks();
      }
      function onUp() {
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
      }
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    });

    graphInner.appendChild(el);
  });

  drawLinks();
  statsEl.appendChild(graph);

  const hint = document.createElement('p');
  hint.className = 'muted object-hint';
  hint.textContent = t('stats-objects-hint');
  statsEl.appendChild(hint);
}

// ---- Event delegation for card interactions ----
// All card events are handled here via delegation on boardEl — no per-card
// listeners. This eliminates O(N×8) listener creation on every render.

boardEl.addEventListener('click', e => {
  const card = e.target.closest('.card');
  if (!card) return;
  const id = card.dataset.id;

  // Link chip: open the linked card instead of this one.
  const linkChip = e.target.closest('.card-link[data-linked]');
  if (linkChip) {
    e.stopPropagation();
    openDetail(linkChip.dataset.linked);
    return;
  }

  // Checkbox: stop propagation so the detail dialog doesn't open.
  if (e.target.closest('.card-select')) {
    e.stopPropagation();
    return;
  }

  // Action buttons: move left/right or delete.
  const actionBtn = e.target.closest('[data-action]');
  if (actionBtn) {
    e.stopPropagation();
    const action = actionBtn.dataset.action;
    if (action === 'left') update(Board.shiftCard(state, id, -1));
    else if (action === 'right') update(Board.shiftCard(state, id, 1));
    else if (action === 'delete') update(Board.deleteCard(state, id));
    return;
  }

  // Card body: open the detail dialog.
  if (e.target.closest('.card-body')) {
    openDetail(id);
  }
});

boardEl.addEventListener('change', e => {
  const tick = e.target.closest('.card-select');
  if (!tick) return;
  const card = tick.closest('.card');
  const id = card.dataset.id;
  if (tick.checked) selected.add(id); else selected.delete(id);
  card.classList.toggle('selected', tick.checked);
  renderSelectionStatus();
});

// Rope glow on hover — delegated via mouseover/mouseout with relatedTarget check.
boardEl.addEventListener('mouseover', e => {
  const card = e.target.closest('.card');
  if (!card) return;
  if (card.contains(e.relatedTarget)) return;   // still inside the same card
  const id = card.dataset.id;
  const c = state.cards[id];
  if (c && (c.links || []).length) { hotCard = id; scheduleDrawRopes(); }
});

boardEl.addEventListener('mouseout', e => {
  const card = e.target.closest('.card');
  if (!card) return;
  if (card.contains(e.relatedTarget)) return;   // still inside the same card
  hotCard = null;
  scheduleDrawRopes();
});

// ---- Drag & drop ----

let dragId = null;
let dragRects = null;   // cached bounding rects, computed once at dragstart
let dropHeaderDate = null;  // date of group header being hovered, if any
const indicator = document.createElement('li');
indicator.className = 'drop-indicator';

// The first rendered card (excluding the dragged one) that the pointer is above;
// the actual insertion index is derived from real card ids at drop time.
// Rects are cached at dragstart to avoid forced layout on every dragover.
function dropIndex(list, y) {
  const cards = [...list.querySelectorAll('.card')].filter(el => el.dataset.id !== dragId);
  const i = cards.findIndex(el => {
    const r = dragRects && dragRects[el.dataset.id] ? dragRects[el.dataset.id] : el.getBoundingClientRect();
    return y < r.top + r.height / 2;
  });
  return { before: cards[i] || null };
}

boardEl.addEventListener('dragstart', e => {
  const card = e.target.closest && e.target.closest('.card');
  if (!card) return;
  dragId = card.dataset.id;
  // Cache all card rects once — layout is stable during a drag.
  dragRects = {};
  boardEl.querySelectorAll('.card').forEach(el => { dragRects[el.dataset.id] = el.getBoundingClientRect(); });
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', dragId);
  requestAnimationFrame(() => card.classList.add('dragging'));
});

boardEl.addEventListener('dragover', e => {
  if (!dragId) return;
  const column = e.target.closest('.column');
  if (!column) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  const list = column.querySelector('.cards');

  // Check if the pointer is directly over a group header. If so, target that
  // group: position the indicator right after the header and remember the date.
  const elUnder = document.elementFromPoint(e.clientX, e.clientY);
  const header = elUnder && elUnder.closest ? elUnder.closest('.group-header') : null;
  if (header && list.contains(header)) {
    dropHeaderDate = header.dataset.date || null;
    // Insert indicator right after the header (before the first card of the group).
    if (header.nextSibling) list.insertBefore(indicator, header.nextSibling);
    else list.appendChild(indicator);
    return;
  }
  dropHeaderDate = null;

  const { before } = dropIndex(list, e.clientY);
  if (before) list.insertBefore(indicator, before); else list.appendChild(indicator);
});

boardEl.addEventListener('drop', e => {
  if (!dragId) return;
  const column = e.target.closest('.column');
  if (!column) return;
  e.preventDefault();
  const list = column.querySelector('.cards');
  const { before } = dropIndex(list, e.clientY);
  const col = state.columns.find(c => c.id === list.dataset.col);
  const id = dragId;

  // If a group header was hovered, drop at the start of that group.
  let headerTargetId = null;
  if (dropHeaderDate) {
    // Find the first card in the column with this due date — that's the
    // first card of the target group. Insert before it.
    const firstInGroup = col.cardIds.find(cid => {
      const c = state.cards[cid];
      return c && c.due === dropHeaderDate && cid !== id;
    });
    if (firstInGroup) {
      headerTargetId = firstInGroup;
    }
  }

  let index = col.cardIds.length;                    // 'end of column' = real end (moveCard clamps anyway)
  if (headerTargetId) {
    const bi = col.cardIds.indexOf(headerTargetId);
    const di = col.cardIds.indexOf(id);
    index = bi - (di > -1 && di < bi ? 1 : 0);
  } else if (before) {
    const bi = col.cardIds.indexOf(before.dataset.id);
    const di = col.cardIds.indexOf(id);
    index = bi - (di > -1 && di < bi ? 1 : 0);        // in-column reorder: anchor shifts when the dragged card is removed in front of it
  }

  // Date rule: dropping into a date-grouped column ("doing"/Planning or
  // "waiting"/On Hold) assigns the drop group's date — either the hovered
  // group header's date, or the date of the card we drop before, or the last
  // card when dropping at the end. If no group date is available (empty
  // column or dropping after undated cards), today's date is used as fallback.
  let dropDueDate;
  if (col.id === 'doing' || col.id === 'waiting') {
    const today = Board.isoDate(new Date());
    if (dropHeaderDate) {
      dropDueDate = dropHeaderDate;
    } else if (before) {
      const beforeCard = state.cards[before.dataset.id];
      dropDueDate = beforeCard && beforeCard.due ? beforeCard.due : today;
    } else {
      const lastId = col.cardIds[col.cardIds.length - 1];
      if (lastId && lastId !== id) {
        const lastCard = state.cards[lastId];
        dropDueDate = lastCard && lastCard.due ? lastCard.due : today;
      } else {
        dropDueDate = today;
      }
    }
  }
  endDrag();
  update(Board.moveCard(state, id, list.dataset.col, index, dropDueDate));
});

boardEl.addEventListener('dragend', endDrag);
boardEl.addEventListener('dragleave', e => {
  if (!boardEl.contains(e.relatedTarget)) indicator.remove();
});

function endDrag() {
  dragId = null;
  dragRects = null;
  dropHeaderDate = null;
  indicator.remove();
  boardEl.querySelectorAll('.dragging').forEach(el => el.classList.remove('dragging'));
}

// ---- Visual ropes: curved cords between linked cards ----
// The SVG overlay is fixed to the viewport, so rope coordinates are plain
// getBoundingClientRect() values. Pointer events stay on the cards.

const ropeBack = document.getElementById('ropes-back');
const ropeFront = document.getElementById('ropes-front');
let hotCard = null;   // hovered card id: its ropes glow, the rest dim

// One rope path between two card rectangles: anchored on the FACING edges
// (so the rope hugs the card borders), with a slight downward sag.
function ropePath(r1, r2) {
  const a = { x: r1.left + r1.width / 2, y: r1.top + r1.height / 2 };
  const b = { x: r2.left + r2.width / 2, y: r2.top + r2.height / 2 };
  let p1, p2;
  if (Math.abs(b.x - a.x) >= Math.abs(b.y - a.y)) {          // side by side
    p1 = { x: b.x >= a.x ? r1.right : r1.left, y: a.y };
    p2 = { x: b.x >= a.x ? r2.left : r2.right, y: b.y };
  } else {                                                   // stacked vertically
    p1 = { x: a.x, y: b.y >= a.y ? r1.bottom : r1.top };
    p2 = { x: b.x, y: b.y >= a.y ? r2.top : r2.bottom };
  }
  const midX = (p1.x + p2.x) / 2, midY = (p1.y + p2.y) / 2;
  const sag = Math.min(40, Math.hypot(p2.x - p1.x, p2.y - p1.y) * 0.15);
  return 'M' + p1.x + ' ' + p1.y + ' Q' + midX + ' ' + (midY + sag) + ' ' + p2.x + ' ' + p2.y;
}

function drawRopes() {
  ropeBack.innerHTML = '';
  ropeFront.innerHTML = '';
  if (view !== 'board') return;                 // stats view hides the board
  const els = {};
  boardEl.querySelectorAll('.card').forEach(el => els[el.dataset.id] = el);
  const drawn = new Set();                       // links are symmetric: draw each pair once
  Object.values(state.cards).forEach(card => {
    (card.links || []).forEach(other => {
      const key = [card.id, other].sort().join('|');
      if (drawn.has(key)) return;
      drawn.add(key);
      if (!els[card.id] || !els[other]) return;  // hidden by a filter: no rope
      const isHot = hotCard === card.id || hotCard === other;
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', ropePath(els[card.id].getBoundingClientRect(), els[other].getBoundingClientRect()));
      // Layering: gray ropes run BEHIND the cards, only glowing ones in front.
      path.setAttribute('class', 'rope' + (isHot ? ' hot' : hotCard ? ' dim' : ''));
      (isHot ? ropeFront : ropeBack).appendChild(path);
    });
  });
}

// Throttle rope redraws to one per animation frame — prevents forced
// synchronous layout on every scroll event.
let ropesRaf = null;
function scheduleDrawRopes() {
  if (ropesRaf) return;
  ropesRaf = requestAnimationFrame(() => { ropesRaf = null; drawRopes(); });
}
window.addEventListener('resize', scheduleDrawRopes);
window.addEventListener('scroll', scheduleDrawRopes, true);   // capture: catches inner scrollers too

// ---- Card detail modal ----

const dialog = document.getElementById('detail');
const form = document.getElementById('detail-form');
const previewEl = document.getElementById('md-preview');
const descArea = form.elements.description;
const logListEl = document.getElementById('detail-log');

// ---- Due-date calendar picker (opens below the due input) ----

const scriptDueInput = form.elements.due;
const scriptDuePickerEl = document.getElementById('due-picker');
const scriptDueCalendarBtn = document.getElementById('due-calendar');
// Month shown by the picker; {y, m} with m 0-based. Starts at the card's due
// date if it has one, otherwise at the current month.
let scriptDpView = null;

function scriptDpParse() {
  // Current field value → ISO, or today when empty/unparseable.
  const iso = parseDueForm(scriptDueInput.value);
  return iso || Board.isoDate(new Date());
}

function scriptDpRender() {
  // Header: ‹ month-name year ›; localized month name and weekday headers via Intl.
  const loc = (I18n_.getLang() || 'de');
  const MN = new Intl.DateTimeFormat(loc, { month: 'long' });
  const WD = new Intl.DateTimeFormat(loc, { weekday: 'short' });
  const first = new Date(scriptDpView.y, scriptDpView.m, 1);
  const today = Board.isoDate(new Date());
  const selected = parseDueForm(scriptDueInput.value);
  const table = document.createElement('table');
  const head = document.createElement('tr');
  // Weekday headers SUNDAY-first: 2018-04-29 was a Sunday, so Apr 29 .. May 5 = So..Sa.
  // Sunday gets dp-sun (red), Monday–Friday get dp-bold.
  for (let i = 0; i < 7; i++) {
    const th = document.createElement('th');
    th.textContent = WD.format(new Date(2018, 3, 29 + i));
    if (i === 0) th.className = 'dp-sun';
    else if (i <= 5) th.className = 'dp-bold';
    head.appendChild(th);
  }
  table.appendChild(head);
  // Leading empties: Sunday-based grid (week starts on Sunday).
  let lead = first.getDay();
  let day = 1 - lead;
  for (let r = 0; r < 6; r++) {
    const tr = document.createElement('tr');
    let any = false;
    for (let c = 0; c < 7; c++, day++) {
      const d = new Date(scriptDpView.y, scriptDpView.m, day);
      const inMonth = d.getMonth() === scriptDpView.m;
      const iso = Board.isoDate(d);
      const td = document.createElement('td');
      if (!inMonth) { td.className = 'dp-empty'; td.textContent = ''; tr.appendChild(td); continue; }
      any = true;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = d.getDate();
      if (c === 0) td.classList.add('dp-sun');                       // red Sundays
      if (iso === today) td.classList.add('dp-today');
      if (selected && iso === selected) td.classList.add('dp-selected');
      btn.addEventListener('click', () => {
        scriptDueInput.value = fmtDueForm(iso);
        scriptDpView = { y: d.getFullYear(), m: d.getMonth() };
        scriptDuePickerEl.hidden = true;
      });
      td.appendChild(btn);
      tr.appendChild(td);
    }
    table.appendChild(tr);
    if (!any) table.removeChild(table.lastChild);
  }
  // Head row: nav buttons + month name + clickable year input
  const headEl = document.createElement('div');
  headEl.className = 'dp-head';
  const prev = document.createElement('button'); prev.type = 'button'; prev.className = 'dp-nav'; prev.textContent = '‹';
  const next = document.createElement('button'); next.type = 'button'; next.className = 'dp-nav'; next.textContent = '›';
  prev.addEventListener('click', () => { const m = (scriptDpView.m + 11) % 12; const y = m === 11 ? scriptDpView.y - 1 : scriptDpView.y; scriptDpView = { y, m }; scriptDpRender(); });
  next.addEventListener('click', () => { const m = (scriptDpView.m + 1) % 12; const y = m === 0 ? scriptDpView.y + 1 : scriptDpView.y; scriptDpView = { y, m }; scriptDpRender(); });
  const nameEl = document.createElement('span');
  nameEl.textContent = MN.format(first) + ' ' + scriptDpView.y;
  headEl.append(prev, nameEl, next);
  // Foot: quick buttons "today" + "clear"
  const footEl = document.createElement('div');
  footEl.className = 'dp-foot';
  const todayBtn = document.createElement('button'); todayBtn.type = 'button'; todayBtn.textContent = t('due-picker-today');
  const clearBtn = document.createElement('button'); clearBtn.type = 'button'; clearBtn.textContent = t('due-picker-clear');
  todayBtn.addEventListener('click', () => {
    const now = new Date();
    scriptDueInput.value = fmtDueForm(Board.isoDate(now));
    scriptDpView = { y: now.getFullYear(), m: now.getMonth() };
    scriptDuePickerEl.hidden = true;
  });
  clearBtn.addEventListener('click', () => { scriptDueInput.value = ''; scriptDuePickerEl.hidden = true; });
  footEl.append(todayBtn, clearBtn);
  // Assemble: replace inner content wholesale (safe: no listeners to leak)
  scriptDuePickerEl.innerHTML = '';
  scriptDuePickerEl.append(headEl, table, footEl);
}

function dpOpen() {
  const base = scriptDpParse();
  scriptDpView = { y: +base.slice(0, 4), m: +base.slice(5, 7) - 1 };
  scriptDpRender();
  scriptDuePickerEl.hidden = false;
}

scriptDueCalendarBtn.addEventListener('click', e => {
  e.preventDefault();
  if (scriptDuePickerEl.hidden) dpOpen(); else scriptDuePickerEl.hidden = true;
});
// Typing closes the picker: the field is the single source of truth.
scriptDueInput.addEventListener('input', () => { scriptDuePickerEl.hidden = true; });
const mdToolbar = document.getElementById('md-toolbar');
const scriptMdTools = document.getElementById('md-tools');
const scriptMdCopy = document.getElementById('md-copy');
let scriptEditingId = null;
let descEditing = false;

// Copy the RENDERED description to the clipboard.
// PRIMARY: a native selection copy — byte-for-byte what Ctrl+C does, and the
// only path that reliably keeps <img> (and <a>) intact. Chromium sanitizes
// HTML written through navigator.clipboard.write(); the native copy pipeline
// does not. execCommand('copy') is deprecated but remains the proven fallback.
document.getElementById('md-copy').addEventListener('click', async () => {
  if (previewEl.innerHTML.trim()) {
    const sel = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(previewEl);
    sel.removeAllRanges();
    sel.addRange(range);
    const ok = document.execCommand('copy');
    sel.removeAllRanges();
    if (ok) return;
  }
  // Fallback 1: async Clipboard API (rich text, possibly minus images).
  try {
    await navigator.clipboard.write([new ClipboardItem({
      'text/html':  new Blob([previewEl.innerHTML], { type: 'text/html' }),
      'text/plain': new Blob([descArea.value], { type: 'text/plain' }),
    })]);
  } catch (e) {
    // Fallback 2: older browser or denied permission — plain text only.
    try { await navigator.clipboard.writeText(descArea.value); } catch (e2) { /* clipboard unavailable */ }
  }
});

// Render the markdown preview from the current textarea content.
function refreshPreview() {
  previewEl.innerHTML = descArea.value ? mdToHtml(descArea.value) : '';
}

// Debounced preview refresh for the input event — avoids re-rendering the
// markdown on every keystroke. 150ms after typing stops.
let previewTimer = null;
function refreshPreviewDebounced() {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(refreshPreview, 150);
}

// Switch the description block between render and edit mode.
// focusTextarea: grab focus into the textarea (USER-initiated switches only,
// e.g. clicking the preview). Programmatic switches (dialog open, blur
// restore) must NEVER steal focus — otherwise they fight with title.focus()
// and every other field in the dialog (focus war on empty descriptions).
function setDescMode(edit, focusTextarea = true) {
  if (scriptMdCopy) scriptMdCopy.hidden = edit;   // visible in render mode only
  // An empty description renders nothing — keep the textarea usable instead.
  if (!edit && !descArea.value.trim()) edit = true;
  descEditing = edit;
  // Height parity between edit and render views: adopt the textarea's CURRENT
  // height (including manual resizes) as the preview's max-height BEFORE the
  // textarea is hidden, so switching modes never moves the layout.
  if (!edit) previewEl.style.maxHeight = descArea.getBoundingClientRect().height + 'px';
  descArea.hidden = !edit;
  previewEl.hidden = edit;
  if (mdToolbar) {
    mdToolbar.hidden = false;                            // container always participates in layout
    if (scriptMdTools) scriptMdTools.classList.toggle('ghosted', !edit);  // format buttons: edit mode only
    if (scriptMdCopy) scriptMdCopy.hidden = edit;                    // copy button: render mode only
  }
  if (edit) {
    if (focusTextarea) {
      descArea.focus();
      // Caret at the end: clicking the preview means "append/edit the text".
      const len = descArea.value.length;
      descArea.setSelectionRange(len, len);
    }
  } else {
    refreshPreview();
  }
}

// Leaving the textarea (tab away, click into another field, Save, …) restores
// the render view. Checked asynchronously: if the focus merely moved (e.g. into
// the toolbar via Tab) or came straight back, the edit mode must survive.
descArea.addEventListener('blur', () => {
  if (!descEditing) return;
  setTimeout(() => {
    if (!descEditing) return;
    const active = document.activeElement;
    if (active === descArea) return;                              // focus came back
    if (mdToolbar && mdToolbar.contains(active)) return;          // tabbed into the toolbar
    setDescMode(false, false);                                    // restore render view, NO focus steal
  }, 0);
});

// Live preview while typing (the textarea is the source of truth either way).
descArea.addEventListener('input', refreshPreviewDebounced);

// ---- Auto-continue lists on Enter ----
// When the cursor is on a list line (checkbox, bullet, or numbered) and the
// user presses Enter, insert a new line with the same marker. Pressing Enter
// on an EMPTY list item (just the marker, no text) ends the list: the marker
// is removed and a plain newline is inserted instead.
descArea.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
  const pos = descArea.selectionStart;
  if (pos !== descArea.selectionEnd) return;  // only when no text is selected
  const val = descArea.value;
  const lineStart = val.lastIndexOf('\n', pos - 1) + 1;
  const lineEnd = val.indexOf('\n', pos);
  const line = val.slice(lineStart, lineEnd === -1 ? val.length : lineEnd);
  const before = val.slice(lineStart, pos);   // text from line start to cursor

  // Match list markers: checkbox (- [ ] / - [x]), bullet (- /* +), numbered (1. / 1))
  const taskMatch = before.match(/^(\s*[-*+]\s+\[(?: |x|X)?\]\s+)(.*)$/);
  const bulletMatch = before.match(/^(\s*[-*+]\s+)(.*)$/);
  const numMatch = before.match(/^(\s*\d+[.)]\s+)(.*)$/);

  let marker = null;
  if (taskMatch) marker = taskMatch[1];
  else if (bulletMatch) marker = bulletMatch[1];
  else if (numMatch) {
    // For numbered lists, increment the number
    const m = numMatch[1].match(/^(\s*)(\d+)([.)]\s+)$/);
    if (m) marker = m[1] + (parseInt(m[2], 10) + 1) + m[3];
  }

  if (!marker) return;  // not a list line, let the default happen

  e.preventDefault();
  const rest = before.slice(marker.length);

  if (!rest.trim()) {
    // Empty list item: remove the marker, insert plain newline (end list)
    descArea.value = val.slice(0, lineStart) + val.slice(lineEnd === -1 ? val.length : lineEnd + 1);
    const newPos = lineStart;
    descArea.setSelectionRange(newPos, newPos);
  } else {
    // Continue the list: insert newline + same marker
    const insert = '\n' + marker;
    descArea.value = val.slice(0, pos) + insert + val.slice(pos);
    const newPos = pos + insert.length;
    descArea.setSelectionRange(newPos, newPos);
  }
  refreshPreviewDebounced();
});

// ---- Paste image (screenshot) into markdown ----
// When the user pastes an image (e.g. a screenshot from the clipboard), scale
// it down to a reasonable size (max 800px on the longer side) via canvas,
// then insert ![image](data:...) at the cursor position. Scaling keeps both
// the display size and the localStorage footprint manageable.
// The data URL is stored in localStorage as part of the card description and
// travels with JSON export/import like any other text.
const MAX_IMAGE_DIM = 800;

descArea.addEventListener('paste', e => {
  const items = e.clipboardData && e.clipboardData.items;
  if (!items) return;
  for (const item of items) {
    if (item.type && item.type.startsWith('image/')) {
      e.preventDefault();
      const file = item.getAsFile();
      if (!file) continue;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          const scale = Math.min(1, MAX_IMAGE_DIM / Math.max(width, height));
          width = Math.round(width * scale);
          height = Math.round(height * scale);

          let dataUrl;
          if (scale < 1) {
            // Scale down via canvas
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);
            dataUrl = canvas.toDataURL('image/png');
          } else {
            dataUrl = reader.result;  // already small enough, use as-is
          }

          const pos = descArea.selectionStart;
          const val = descArea.value;
          const alt = 'image';
          const ins = '![' + alt + '](' + dataUrl + ')';
          descArea.value = val.slice(0, pos) + ins + val.slice(descArea.selectionEnd);
          const newPos = pos + ins.length;
          descArea.setSelectionRange(newPos, newPos);
          refreshPreview();
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
      return;  // only handle the first image
    }
  }
});

// ---- Markdown toolbar: formatting buttons above the description textarea ----
// Actions operate on the textarea's current selection. All button clicks go
// through mousedown+preventDefault so the textarea never loses focus and the
// selection survives. The textarea stays the single source of truth: the
// toolbar only rewrites `descArea.value` and restores a sensible selection.

// Selection index helper: focus FIRST, then read [start, end] — an unfocused
// textarea may not report a valid selection.
function mdSel() {
  descArea.focus();
  return [descArea.selectionStart, descArea.selectionEnd];
}

// Wrap the selection (or insert bare markup) with pre/post. Pressing the same
// button again on wrapped text removes the markup. Ends with a COLLAPSED
// caret right at the edit location — never a selection, so typing cannot
// overwrite the formatted text, and the caret never jumps to the far end.
function mdWrap(pre, post) {
  const [s, e] = mdSel();
  const val = descArea.value;
  const sel = val.slice(s, e);
  const before = val.slice(0, s), after = val.slice(e);
  let caret;
  if (sel && before.endsWith(pre) && after.startsWith(post)) {
    // Toggle off: strip the surrounding markup.
    descArea.value = before.slice(0, -pre.length) + sel + after.slice(post.length);
    caret = s - pre.length + sel.length;          // caret right after the un-wrapped text
  } else if (sel) {
    descArea.value = before + pre + sel + post + after;
    caret = s + pre.length + sel.length + post.length;  // caret after the closing markup
  } else {
    // No selection: insert bare markers, caret between them.
    descArea.value = before + pre + post + after;
    caret = s + pre.length;
  }
  descArea.setSelectionRange(caret, caret);
  refreshPreview();
}

// Wrap the selection (or insert an empty block) in a fenced code block:
// ```\n...selection...\n```. The caret ends up inside the block.
function mdCodeBlock() {
  const [s, e] = mdSel();
  const val = descArea.value;
  const sel = val.slice(s, e);
  const before = val.slice(0, s), after = val.slice(e);
  const fence = '```\n';
  const close = '\n```';
  let caret;
  if (sel) {
    descArea.value = before + fence + sel + close + after;
    caret = s + fence.length + sel.length + 1;  // start of the closing fence
  } else {
    descArea.value = before + fence + close + after;
    caret = s + fence.length;                    // inside the empty block
  }
  descArea.setSelectionRange(caret, caret);
  refreshPreview();
}

// Insert a date marker line: ---- DD.MM.YYYY HH:MM ----...----
// The cursor ends up on a fresh line below the marker, ready for typing.
function mdDateStamp() {
  const [s, e] = mdSel();
  const val = descArea.value;
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  const dateStr = pad(now.getDate()) + '.' + pad(now.getMonth() + 1) + '.' + now.getFullYear();
  const timeStr = pad(now.getHours()) + ':' + pad(now.getMinutes());
  const marker = '---- ' + dateStr + ' ' + timeStr + ' ' + '-'.repeat(40);
  const ins = marker + '\n';
  descArea.value = val.slice(0, s) + ins + val.slice(e);
  const newPos = s + ins.length;
  descArea.setSelectionRange(newPos, newPos);
  refreshPreview();
}

// Line-prefix actions (h1/h2/h3, bullet list, task list): applied to every
// line touched by the selection. A line that already carries the SAME prefix
// loses it; any other prefix is REPLACED (e.g. task -> bullet).
const scriptMdPrefixes = { h1: '# ', h2: '## ', h3: '### ', ul: '- ', task: '- [ ] ' };
const scriptMdPrefixRe = /^(#{1,3}\s+|[-*]\s+\[(?: |x|X)\]\s+|[-*]\s+)?/;

function mdPrefix(kind) {
  const [s, e] = mdSel();
  const val = descArea.value;
  const ls = val.lastIndexOf('\n', s - 1) + 1;       // start of the first line
  let le = val.indexOf('\n', Math.max(ls, e));        // end of the last line
  if (le === -1) le = val.length;
  const want = scriptMdPrefixes[kind];
  const text = val.slice(ls, le).split('\n').map(line => {
    const m = line.match(scriptMdPrefixRe);
    const cur = m && m[1] ? m[1] : '';
    const body = line.slice(cur.length);
    return cur === want ? body : want + body;         // same prefix -> toggle off
  }).join('\n');
  descArea.value = val.slice(0, ls) + text + val.slice(le);
  descArea.setSelectionRange(ls + text.length, ls + text.length);   // caret at the END of the block
  refreshPreview();
}

// Insert a link/image template at the selection. The caret ends up collapsed
// right after the closing parenthesis — no URL preselection, no jump.
function mdInsert(isImage) {
  const [s, e] = mdSel();
  const val = descArea.value;
  const label = val.slice(s, e) || (isImage ? 'Bild' : 'Text');
  const URL_PH = 'https://…';
  const ins = (isImage ? '![' : '[') + label + '](' + URL_PH + ')';
  descArea.value = val.slice(0, s) + ins + val.slice(e);
  descArea.setSelectionRange(s + ins.length, s + ins.length);
  refreshPreview();
}

// ---- Card link search in the markdown toolbar ----
// A textbox in the toolbar lets the user search for another card by ID or
// title. Matching cards appear in a dropdown below the toolbar; selecting one
// inserts a markdown deep link [Title](index.html?detail-id=cardId) at the
// textarea cursor position.
const mdCardLinkSearch = document.getElementById('md-cardlink-search');
const mdCardLinkList = document.getElementById('md-cardlink-list');

function renderMdCardLinkList(query) {
  const q = query.trim().toLowerCase();
  const candidates = Object.values(state.cards).filter(c => c.id !== scriptEditingId);
  const hits = !q ? [] : candidates.filter(c => {
    const hay = '[' + c.id + '] ' + c.title;
    return Board.fuzzyMatch(query, hay) !== null || hay.toLowerCase().includes(q);
  });
  mdCardLinkList.innerHTML = '';
  if (!q) { mdCardLinkList.hidden = true; return; }
  if (!hits.length) {
    mdCardLinkList.textContent = t('link-no-hits');
    mdCardLinkList.hidden = false;
    return;
  }
  hits.forEach(c => {
    const item = document.createElement('div');
    item.className = 'lp-item';
    item.textContent = '[' + c.id + '] ' + c.title;
    item.addEventListener('mousedown', e => {
      e.preventDefault();
      insertMdCardLink(c);
      mdCardLinkSearch.value = '';
      mdCardLinkList.hidden = true;
      descArea.focus();
    });
    mdCardLinkList.appendChild(item);
  });
  mdCardLinkList.hidden = false;
}

function insertMdCardLink(card) {
  const [s, e] = mdSel();
  const val = descArea.value;
  const selected = val.slice(s, e);
  const label = selected || card.title;
  const ins = '[' + label + '](index.html?detail-id=' + card.id + ')';
  descArea.value = val.slice(0, s) + ins + val.slice(e);
  const newPos = s + ins.length;
  descArea.setSelectionRange(newPos, newPos);
  refreshPreview();
}

mdCardLinkSearch.addEventListener('input', () => renderMdCardLinkList(mdCardLinkSearch.value));
mdCardLinkSearch.addEventListener('focus', () => renderMdCardLinkList(mdCardLinkSearch.value));
mdCardLinkSearch.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    e.preventDefault();
    mdCardLinkSearch.value = '';
    mdCardLinkList.hidden = true;
    descArea.focus();
  } else if (e.key === 'Enter') {
    e.preventDefault();
    const first = mdCardLinkList.querySelector('.lp-item');
    if (first) first.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
  }
});
mdCardLinkSearch.addEventListener('blur', () => {
  setTimeout(() => {
    if (!mdCardLinkList.contains(document.activeElement)
        && document.activeElement !== mdCardLinkSearch) {
      mdCardLinkList.hidden = true;
    }
  }, 0);
});

// mousedown on a toolbar button must NOT steal focus from the textarea.
mdToolbar.addEventListener('mousedown', e => {
  if (e.target.closest('button[data-md]')) e.preventDefault();
});

mdToolbar.addEventListener('click', e => {
  const btn = e.target.closest('button[data-md]');
  if (!btn) return;
  switch (btn.dataset.md) {
    case 'h1': case 'h2': case 'h3': case 'ul': case 'task': mdPrefix(btn.dataset.md); break;
    case 'bold': mdWrap('**', '**', 'Text'); break;
    case 'italic': mdWrap('*', '*', 'Text'); break;
    case 'underline': mdWrap('_', '_', 'Text'); break;
    case 'code': mdWrap('`', '`'); break;
    case 'codeblock': mdCodeBlock(); break;
    case 'datestamp': mdDateStamp(); break;
    case 'link': mdInsert(false); break;
    case 'img': mdInsert(true); break;
  }
});

// Render the card's change log into the collapsible history section (newest first).
// The log texts themselves are stored data and stay in the language they were
// written in (see design decision); only UI chrome is translated.
function renderHistory(card) {
  logListEl.innerHTML = '';
  const entries = [...(card.log || [])].reverse();   // newest on top
  if (!entries.length) {
    const li = document.createElement('li');
    li.textContent = t('detail-log-empty');
    logListEl.appendChild(li);
    return;
  }
  entries.forEach(e => {
    const li = document.createElement('li');
    const time = document.createElement('span');
    time.className = 'log-time';
    time.textContent = fmtTs(e.ts);
    li.appendChild(time);
    li.appendChild(document.createTextNode(e.text));
    logListEl.appendChild(li);
  });
}

function openDetail(id) {
  const card = state.cards[id];
  if (!card) return;
  scriptEditingId = id;
  setDetailParam(id);
  form.elements.title.value = card.title;
  descArea.value = card.description || '';
  refreshPreview();                             // render NOW: the preview must never open empty
  form.elements.priority.value = card.priority || 'none';
  form.elements.due.value = fmtDueForm(card.due || '');
  form.elements.tags.value = (card.tags || []).join(', ');
  form.elements.affects.value = (card.affects || []).join(', ');
  document.getElementById('detail-id').textContent = '[' + card.id + ']';
  const col = state.columns[Board.findColumnIndex(state, id)];
  document.getElementById('detail-col').textContent = col ? t('detail-in', col.title) : '';
  linkDraft = [...(card.links || [])];
  scriptLinkSearch.value = '';
  renderLinkChips();
  document.getElementById('link-list').hidden = true;
  renderHistory(card);                          // populate the history section
  dialog.showModal();
  setDescMode(false, false);                    // render view first, NO focus steal
  form.elements.title.focus();
}

function mdToHtml(src) {
  const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
  const esc = s => s.replace(/[&<>"]/g, c => ESC_MAP[c]);
  const inline = s => {
    // Stash rendered <img> AND <a> tags BEFORE the other rules run: their
    // src/href may contain characters (_/*`...) that bold/italic/underline
    // would otherwise corrupt (e.g. heise CDN paths like _www-heise-de_).
    const keep = [];
    const stash = html => { keep.push(html); return '\x00K' + (keep.length - 1) + '\x00'; };
    s = s
      .replace(/!\[([^\]]*)\]\(((?:https?:\/\/|data:image\/)[^\s)]+)\)/g,
        (m, alt, url) => stash('<img src="' + url + '" alt="' + alt + '">'))
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*\n]+)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\(((?:https?:\/\/|index\.html\?detail-id=|\?detail-id=)[^\s)]+)\)/g,
        (m, txt, url) => {
          const isInternal = url.startsWith('index.html?') || url.startsWith('?detail-id=');
          const target = isInternal ? '' : ' target="_blank" rel="noopener"';
          return stash('<a href="' + url + '"' + target + '>' + txt + '</a>');
        })
      .replace(/(^|[^A-Za-z0-9_])_([^_\n]+)_(?![A-Za-z0-9_])/g, '$1<u>$2</u>');
    // Restore the stashed tags – their URLs are now untouchable.
    return s.replace(/\x00K(\d+)\x00/g, (m, i) => keep[+i]);
  };
  const lines = esc(String(src || '')).split(/\r?\n/);
  const out = [];
  let list = null, para = [];
  let taskNo = 0;
  let inCodeBlock = false;
  let codeBlockLines = [];
  const closeList = () => { if (list) { out.push('</' + list + '>'); list = null; } };
  const flushPara = () => { if (para.length) { out.push('<p>' + para.map(inline).join('<br>') + '</p>'); para = []; } };

  lines.forEach(raw => {
    const l = raw.trimEnd();

    // Code block fence (```) — toggles code block mode
    if (l.match(/^```/)) {
      flushPara(); closeList();
      if (!inCodeBlock) {
        inCodeBlock = true;
        codeBlockLines = [];
      } else {
        inCodeBlock = false;
        out.push('<pre><code>' + codeBlockLines.join('\n') + '</code></pre>');
        codeBlockLines = [];
      }
      return;
    }

    // Inside a code block: collect raw lines, no formatting
    if (inCodeBlock) {
      codeBlockLines.push(raw);
      return;
    }

    const h = l.match(/^(#{1,3})\s+(.*)/);
    if (h) {
      flushPara(); closeList();
      const tag = ['h3', 'h4', 'h5'][h[1].length - 1];
      out.push('<' + tag + '>' + inline(h[2]) + '</' + tag + '>');
      return;
    }

    const task = l.match(/^[-*]\s+\[( |x|X)?\]\s+(.*)/);
    const ul = task || l.match(/^[-*]\s+(.*)/);
    const ol = !ul && l.match(/^\d+[.)]\s+(.*)/);
    if (ul || ol) {
      flushPara();
      const want = ul ? 'ul' : 'ol';
      if (list !== want) { closeList(); out.push('<' + want + '>'); list = want; }
      if (task) {
        taskNo++;
        const on = task[1] && task[1] !== ' ' ? ' on' : '';
        out.push('<li class="task" data-task="' + taskNo + '"><span class="cbx' + on + '">' + (on ? '✓' : '') + '</span> ' + inline(task[2]) + '</li>');
      } else {
        out.push('<li>' + inline((ul || ol)[1]) + '</li>');
      }
    } else if (!l.trim()) {
      flushPara(); closeList();
      out.push('<br>');                       // every blank line renders as a visible line break
    } else {
      closeList(); para.push(l);
    }
  });
  // Close any unclosed code block
  if (inCodeBlock) {
    out.push('<pre><code>' + codeBlockLines.join('\n') + '</code></pre>');
  }
  flushPara(); closeList();
  return out.join('\n').replace(/(?:\s|<br>)+$/, '');   // trim trailing blank lines from the end
}

// Toggle the n-th task checkbox in the raw description source ("- [ ]" <-> "- [x]").
function toggleTaskInSrc(src, n) {
  let i = 0;
  return String(src || '').replace(/^[-*]\s+\[( |x|X)?\]\s+/gm, (m, mark) => {
    if (++i !== n) return m;
    return m.replace(/\[( |x|X)?\]/, mark && mark !== ' ' ? '[ ]' : '[x]');
  });
}

// ---- Link picker: searchable multi-select for linked cards ----
let linkDraft = []; // chosen card ids while the dialog is open

function linkCandidates() {
  return Object.values(state.cards).filter(c => c.id !== scriptEditingId);
}

// Filter candidates by query: fuzzy match (Board.fuzzyMatch) over "[id] title",
// falling back to plain substring match for very short queries.
function linkFiltered(query) {
  const q = query.trim().toLowerCase();
  if (!q) return linkCandidates();
  return linkCandidates().filter(c => {
    const hay = '[' + c.id + '] ' + c.title;
    const f = Board.fuzzyMatch(query, hay);
    return f !== null || hay.toLowerCase().includes(q);
  });
}

function renderLinkChips() {
  const box = document.getElementById('link-chips');
  box.innerHTML = '';
  linkDraft.forEach(id => {
    const card = state.cards[id];
    const chip = document.createElement('span');
    chip.className = 'card-link';
    chip.textContent = '[' + id + '] ' + (card ? card.title : t('link-unknown'));
    chip.title = t('link-remove-title');
    chip.addEventListener('click', () => {
      linkDraft = linkDraft.filter(x => x !== id);
      renderLinkChips();
    });
    box.appendChild(chip);
  });
}

function renderLinkList(query) {
  const list = document.getElementById('link-list');
  const hits = linkFiltered(query);
  list.innerHTML = '';
  if (!hits.length) {
    list.textContent = t('link-no-hits');
    list.hidden = false;
    return;
  }
  hits.forEach(c => {
    const item = document.createElement('div');
    item.className = 'lp-item' + (linkDraft.includes(c.id) ? ' picked' : '');
    item.textContent = '[' + c.id + '] ' + c.title + (linkDraft.includes(c.id) ? ' ✓' : '');
    // mousedown fires before the input's blur, so the list stays usable.
    item.addEventListener('mousedown', e => {
      e.preventDefault();
      if (linkDraft.includes(c.id)) linkDraft = linkDraft.filter(x => x !== c.id);
      else linkDraft.push(c.id);
      renderLinkChips();
      renderLinkList(document.getElementById('link-search').value);
    });
    list.appendChild(item);
  });
  list.hidden = false;
}

const scriptLinkSearch = document.getElementById('link-search');
scriptLinkSearch.addEventListener('input', () => renderLinkList(scriptLinkSearch.value));
scriptLinkSearch.addEventListener('focus', () => renderLinkList(scriptLinkSearch.value));
scriptLinkSearch.addEventListener('blur', () => { document.getElementById('link-list').hidden = true; });
scriptLinkSearch.addEventListener('keydown', e => {
  if (e.key === 'Escape') { scriptLinkSearch.value = ''; document.getElementById('link-list').hidden = true; }
  else if (e.key === 'Enter') {
    e.preventDefault();                       // never submit the dialog from the picker
    const first = linkFiltered(scriptLinkSearch.value)[0];
    if (first) {
      if (!linkDraft.includes(first.id)) linkDraft.push(first.id);
      renderLinkChips();
    }
    scriptLinkSearch.value = '';
    renderLinkList('');
  }
});
document.getElementById('link-confirm').addEventListener('click', () => {
  document.getElementById('link-list').hidden = true;
  scriptLinkSearch.blur();
});

// Clicking the render view swaps to the raw textarea — with three exceptions
// that stay in the render view: task checkboxes (toggle in place), hyperlinks
// (the browser opens them in a new tab), and images (inert content).
previewEl.addEventListener('click', e => {
  if (e.target.closest('a')) return;              // hyperlink: let the browser navigate
  if (e.target.closest('img')) return;            // image: inert, never enters edit mode
  const li = e.target.closest('li.task');
  if (li) {
    descArea.value = toggleTaskInSrc(descArea.value, Number(li.dataset.task));
    refreshPreview();
    return;
  }
  setDescMode(true);
});

// ---- Tag/Affects suggestion dropdowns ----
// Like the link picker: a dropdown opens below the input, filtered by the
// current token (text after the last comma). Clicking a suggestion replaces
// the current token. Free text entry is always allowed.

function setupSuggest(input, dropdown, getAll) {
  let cached = null;   // computed once on focus, reused for input filtering

  function currentToken() {
    const val = input.value;
    const lastComma = val.lastIndexOf(',');
    return (lastComma >= 0 ? val.slice(lastComma + 1) : val).trim().toLowerCase();
  }

  function renderSuggest() {
    const token = currentToken();
    const existing = input.value.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    const matches = cached.filter(v =>
      !existing.includes(v.toLowerCase()) &&
      (!token || v.toLowerCase().includes(token))
    );
    dropdown.innerHTML = '';
    if (!matches.length) { dropdown.hidden = true; return; }
    matches.forEach(v => {
      const item = document.createElement('div');
      item.className = 'suggest-item';
      item.textContent = v;
      item.addEventListener('mousedown', e => {
        e.preventDefault();
        const val = input.value;
        const lastComma = val.lastIndexOf(',');
        const before = lastComma >= 0 ? val.slice(0, lastComma + 1) + ' ' : '';
        input.value = before + v;
        dropdown.hidden = true;
        input.focus();
      });
      dropdown.appendChild(item);
    });
    dropdown.hidden = false;
  }

  input.addEventListener('input', renderSuggest);
  input.addEventListener('focus', () => { cached = getAll(); renderSuggest(); });
  input.addEventListener('blur', () => setTimeout(() => { dropdown.hidden = true; }, 0));
}

setupSuggest(form.elements.tags, document.getElementById('tags-suggest'), () => Board.allTags(state));
setupSuggest(form.elements.affects, document.getElementById('affects-suggest'), () => Board.allAffects(state));

form.addEventListener('submit', e => {
  e.preventDefault();
  if (scriptEditingId) {
    const card = state.cards[scriptEditingId];
    const fromCol = state.columns[Board.findColumnIndex(state, scriptEditingId)];
    const newDue = parseDueForm(form.elements.due.value);   // form shows DD.MM.YYYY, model stores ISO
    const dueChanged = newDue !== (card.due || '');
    const movedToDoing = fromCol && fromCol.id === 'todo' && newDue;
    let next = Board.updateCard(state, scriptEditingId, {
      title: form.elements.title.value,
      description: descArea.value,
      priority: form.elements.priority.value,
      due: newDue,
      tags: form.elements.tags.value,
      affects: form.elements.affects.value,
    });
    next = Board.setLinks(next, scriptEditingId, linkDraft);   // symmetric: updates BOTH ends
    // Date rule: a todo card that gets a due date moves to "doing" (Planned).
    if (movedToDoing) {
      const doingCol = next.columns.find(c => c.id === 'doing');
      if (doingCol) {
        next = Board.moveCard(next, scriptEditingId, 'doing', doingCol.cardIds.length);
      }
    }
    // Skip the O(N log N) column sort when only non-structural fields changed.
    update(next, dueChanged || movedToDoing);
  }
  dialog.close();
});

document.getElementById('detail-cancel').addEventListener('click', () => dialog.close());
document.getElementById('detail-delete').addEventListener('click', () => {
  if (scriptEditingId && confirm(t('confirm-delete-card'))) update(Board.deleteCard(state, scriptEditingId));
  dialog.close();
});

// DELIBERATE UX DECISION: the detail dialog does NOT close on clicks — neither
// on the backdrop nor anywhere inside the dialog. Closing is an explicit user
// action via the Speichern / Abbrechen / Löschen buttons only, so an errant
// click outside the textarea can never silently discard edits.
// (Native Escape still closes the dialog; that is documented in the shortcuts
// help and intentionally kept.)

dialog.addEventListener('close', () => { scriptEditingId = null; setDetailParam(null); scriptDuePickerEl.hidden = true; });

// ---- Startup: resolve language, then translate and render ----
I18n_.setLang(I18n_.detectLang(null, localStorage)).then(() => {
  document.documentElement.lang = I18n_.getLang();
  applyI18n();
  renderLangSelect();
  render();

  // Auto-promote stale cards on first open (single undoable sweep, see autoPromote).
  autoPromote();

  // ---- Deep-link startup: open the linked card after the initial render ----
  const wanted = detailParam();
  if (wanted) {
    const id = state.cards[wanted] ? wanted : (state.cards['c' + wanted] ? 'c' + wanted : null);
    if (id) openDetail(id);
    else console.warn(t('console-deep-link-missing', [wanted, boardName()]));
  }
});
