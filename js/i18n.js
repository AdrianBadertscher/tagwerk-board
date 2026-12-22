// i18n.js — Core internationalization with lazy-loaded language catalogs.
// German is bundled inline as the fallback; all other languages are loaded
// dynamically from js/i18n/<code>.js on first use.
//
// Architecture mirrors board.js/history.js: works in the browser
// (window.I18n_) and in Node (module.exports) for tests.
//
// Adding a language:
//   1. Create js/i18n/<code>.js with: I18n_.register('<code>', { ...catalog... });
//   2. Add { code, label } to the LANGUAGES list below.
//   3. Nothing else — missing keys fall back to German, so partial catalogs are safe.
//
// Placeholders use %s (one string value), e.g. confirmDeleteCard.

(function (root) {
  'use strict';

  const DEFAULT_LANG = 'de';

  // ---- German catalog (bundled inline, always available as fallback) ----
  // Key naming: html elements = the element id, dynamic UI = camelCase.
  const de = {
    // Header / toolbar
    'Kanban Board': 'Tagwerk Board',
    'board-select': 'Aktuelles Board',
    'board-new': '+ Neu',
    'board-new-title': 'Neues Board',
    'board-rename': 'Umbenennen',
    'board-rename-title': 'Board umbenennen',
    'board-delete': 'Löschen',
    'board-delete-title': 'Board löschen',
    'undo': '↶ Zurück',
    'undo-title': 'Zurück (Ctrl+Z)',
    'undo-aria': 'Zurück',
    'redo': '↷ Wiederholen',
    'redo-title': 'Wiederholen (Ctrl+Y)',
    'redo-aria': 'Wiederholen',
    'view-toggle': '📊 Statistiken',
    'theme-toggle-title': 'Hell-/Dunkelmodus umschalten',
    'export': '⇩ Export',
    'export-title': 'Alle Boards als JSON-Backup exportieren (Ctrl+S)',
    'import': '⇧ Import',
    'import-title': 'Ein Board aus einer JSON-Datei importieren',
    'help': '?',
    'help-title': 'Tastaturkürzel (?)',
    'help-aria': 'Tastaturkürzel',

    // Filters
    'search': 'Suche nach Karten… (/)',
    'search-aria': 'Karten durchsuchen',
    'filter-tag-aria': 'Nach Tag filtern',
    'filter-affect-aria': 'Nach Betrifft filtern',
    'all-tags': 'Alle Tags',
    'all-affects': 'Alle Betrifft',
    'filter-prio-aria': 'Nach Priorität filtern',
    'all-priorities': 'Alle Prioritäten',
    'prio-high': 'Hoch',
    'prio-medium': 'Mittel',
    'prio-low': 'Tief',
    'prio-none': 'Keine',
    'filter-due-aria': 'Nach Fälligkeitsdatum filtern',
    'all-dates': 'Alle Daten',
    'due-overdue': 'Überfällig',
    'due-today': 'Heute fällig',
    'due-week': 'Nächste 7 Tage',
    'due-until-today': 'Heute oder älter',
    'due-none': 'Ohne Datum',
    'filter-clear': 'Löschen',
    'selection-clear': 'Auswahl aufheben',
    'move-target-aria': 'Ziel-Board wählen',
    'move-to-board': 'Zu Board schieben',
    'move-to-board-title': 'Markierte Karten in ein anderes Board verschieben',

    // Board
    'add-input-placeholder': 'Task hinzufügen…',
    'add-input-aria': 'Neuer Task-Titel',
    'add-submit': 'Hinzufügen',
    'over-wip-title': 'Über dem WIP-Limit von %s',
    'filter-status': '%s von %s Karten',

    // Cards
    'open-details': 'Details öffnen',
    'has-desc-title': 'Hat Beschreibung',
    'move-left': 'Nach links',
    'move-right': 'Nach rechts',
    'delete': 'Löschen',
    'card-select-title': 'Karte auswählen',
    'card-select-aria': 'Karte %s auswählen',
    'link-chip-title': 'Verknüpfte Karte %s',
    'selection-status': '%s Karte(n) ausgewählt',

    // Detail dialog
    'detail-heading': 'Karten Details',
    'detail-title-label': 'Titel',
    'detail-description-label': 'Beschreibung',
    'detail-priority-label': 'Priorität',
    'detail-due-label': 'Bis',
    'due-calendar-title': 'Kalender öffnen',
    'due-picker-today': 'Heute',
    'due-picker-clear': 'Leeren',
    'detail-links-label': 'Verknüpfte Karten (ID oder Titel tippen zum Suchen)',
    'link-search-placeholder': 'z.B. c6 oder Suchwort…',
    'link-confirm': '✓ Übernehmen',
    'link-confirm-title': 'Auswahl übernehmen und Liste schliessen',
    'link-no-hits': 'Keine Treffer',
    'link-remove-title': 'Klicken zum Entfernen',
    'link-unknown': '(unbekannt)',
    'detail-tags-label': 'Tags',
    'tags-placeholder': 'e.g. bug, frontend',
    'detail-affects-label': 'Betrifft',
    'affects-placeholder': 'e.g. team, projekt-x',
    'detail-history-summary': 'Verlauf',
    'detail-log-empty': 'Keine Änderungen aufgezeichnet.',
    'detail-cancel': 'Abbrechen',
    'detail-save': 'Speichern',
    'detail-in': 'In %s',
    'md-copy': '📋 Kopieren',
    'md-copy-title': 'Beschreibung als Rich-Text in die Zwischenablage kopieren',

    // Shortcuts dialog
    'shortcuts-heading': 'Tastaturkürzel',
    'shortcut-focus-search': 'Fokus Suche',
    'shortcut-esc-clear': 'Löscht die Suche / Dialog schliessen',
    'shortcut-undo': 'Zurück',
    'shortcut-redo': 'Wiederholen',
    'shortcut-export': 'Board exportieren',
    'shortcut-new-task': 'Neuer Task (Fokus Hinzufügen)',
    'shortcut-stats': 'Zu Statistik Sicht',
    'shortcut-help': 'Zeigt die Hilfe',
    'shortcuts-note': 'Zieh die Karten zwischen den Spalten, oder benutze die ← → Buttons (nützlich auf Touch Screens). Klicke auf eine Karte zum Bearbeiten.',
    'shortcuts-close': 'Schliessen',

    // Stats view
    'stats-aria': 'Board-Statistiken',
    'view-toggle-board': '▦ Board',
    'view-toggle-stats': '📊 Stats',
    'stats-cards-per-column': 'Karten pro Spalte',
    'stats-wip-limits': 'WIP-Limits',
    'stats-wip-hint': 'Max. Karten pro Spalte. 0 = kein Limit.',
    'stats-planned-group-wip': 'Geplant (Gruppen-Limit)',
    'stat-total': 'Karten insgesamt',
    'stat-overdue': 'Überfällig',
    'stat-due-today': 'Heute fällig',
    'stat-done': 'Fertig',
    'stat-high-priority': 'Hohe Priorität',
    'stats-over-wip': '⚠ Über WIP-Limit: %s',

    // Stats sub-views: Overview / Objects
    'stats-tab-overview': 'Übersicht',
    'stats-tab-objects': 'Objekte',
    'stats-objects-filter': 'Filtern…',
    'stats-objects-color': 'Farbe:',
    'stats-color-duration': 'Dauer',
    'stats-color-tag': 'Tag',
    'stats-color-affects': 'Betrifft',
    'stats-objects-hint': 'Karten als Rechtecke mit [ID] – Titel, #Tags und @Betrifft. Ziehen zum Positionieren, Klick öffnet die Karte. Linien zeigen Verbindungen.',

    // Prompts / confirms / alerts
    'prompt-new-board': 'Name für das neue Board:',
    'prompt-default-new-board': 'Board %s',
    'prompt-rename-board': 'Board umbenennen:',
    'confirm-delete-board': 'Board "%s" und alle seine Karten löschen?',
    'prompt-move-new-board': 'Name für das neue Board:',
    'confirm-move-new-board': '%s Karte(n) ins neue Board "%s" verschieben?',
    'confirm-move-board': '%s Karte(n) nach "%s" verschieben?',
    'alert-pick-target': 'Bitte erst ein Ziel-Board im Dropdown wählen.',
    'alert-invalid-json': 'Diese Datei ist kein gültiges JSON.',
    'alert-no-valid-boards': 'Keine gültigen Boards in diesem Bundle gefunden.',
    'alert-imported': '%s Board(s) importiert%s.',
    'alert-import-skipped': ', %s übersprungen (siehe Konsole)',
    'alert-not-a-board': 'Diese Datei ist kein gültiger Tagwerk-Board-Export.',
    'alert-storage-quota': 'Speicherplatz 부족! Das Board konnte nicht gespeichert werden. Bitte exportieren Sie ein Backup und löschen Sie alte Boards.',
    'confirm-delete-card': 'Diese Karte löschen?',

    // Console warnings (non-UI, but localized for completeness)
    'console-query-blocked': 'Query-Link blockiert (%s) – verwende stattdessen Hash-Link.',
    'console-deep-link-missing': 'Deeplink: Karte "%s" nicht gefunden in Board "%s".',
    'console-export-missing': 'Export: keine gespeicherten Daten für Board "%s" (%s), wird übersprungen.',
    'console-import-skipped': 'Import: ungültige(s) Board(s) übersprungen: %s.',

    // Language picker (added UI element)
    'lang-select-aria': 'Sprache wählen',
  };


  // ---- Registry ----------------------------------------------------------
  // Label is the native name (shown in the language picker).
  const LANGUAGES = [
    { code: 'de', label: 'Deutsch' },
    { code: 'en', label: 'English' },
    { code: 'fr', label: 'Français' },
    { code: 'it', label: 'Italiano' },
    { code: 'pl', label: 'Polski' },
    { code: 'es', label: 'Español' },
    { code: 'nl', label: 'Nederlands' },
    { code: 'cs', label: 'Čeština' },
  ];

  // Catalogs loaded so far. German is always present; others load on demand.
  const LANGS = { de };
  const loading = {};   // code -> Promise, to dedupe concurrent loads
  let current = DEFAULT_LANG;

  // Register a language catalog (called by js/i18n/<code>.js files).
  function register(code, catalog) {
    LANGS[code] = catalog;
    if (loading[code]) { loading[code].resolve(); delete loading[code]; }
  }

  // Dynamically load a language catalog via a <script> tag.
  // Returns a Promise that resolves when the catalog is registered.
  function loadLang(code) {
    if (LANGS[code]) return Promise.resolve();
    if (loading[code]) return loading[code].promise;
    let resolve;
    const promise = new Promise(r => { resolve = r; });
    loading[code] = { promise, resolve };
    const script = document.createElement('script');
    script.src = 'js/i18n/' + code + '.js';
    script.onerror = () => {
      console.warn('Failed to load language catalog: ' + code);
      delete loading[code];
      resolve();
    };
    document.head.appendChild(script);
    return promise;
  }

  // t('key') -> translated text.
  // t('key', v1) / t('key', [v1, v2]) -> replaces each %s in order.
  // Missing keys fall back to the German catalog, then to the key itself,
  // so a partial or not-yet-loaded catalog never breaks the UI.
  function t(key, args) {
    const cat = LANGS[current] || LANGS[DEFAULT_LANG];
    let str = (key in cat) ? cat[key]
            : (key in LANGS[DEFAULT_LANG]) ? LANGS[DEFAULT_LANG][key]
            : key;
    if (args !== undefined) {
      const vals = Array.isArray(args) ? args : [args];
      vals.forEach(v => { str = str.replace('%s', String(v)); });
    }
    return str;
  }

  // Set the current language. Loads the catalog dynamically if needed.
  // Returns a Promise that resolves when the catalog is available.
  function setLang(code) {
    if (!LANGUAGES.some(l => l.code === code)) code = DEFAULT_LANG;
    current = code;
    return loadLang(code);
  }

  function getLang() {
    return current;
  }

  // Pick the initial language: explicit argument, then persisted choice
  // (localStorage), then browser language, then default.
  function detectLang(preferred, storage) {
    const valid = c => LANGUAGES.some(l => l.code === c);
    if (preferred && valid(preferred)) return preferred;
    try {
      if (storage) {
        const saved = JSON.parse(storage.getItem('kanban-lang:v1'));
        if (saved && valid(saved)) return saved;
      }
    } catch (e) { /* ignore */ }
    for (const l of navigator.languages || [navigator.language]) {
      const base = String(l).slice(0, 2).toLowerCase();
      if (valid(base)) return base;
    }
    return DEFAULT_LANG;
  }

  function persistLang(code, storage) {
    if (!LANGUAGES.some(l => l.code === code)) return;
    try { if (storage) storage.setItem('kanban-lang:v1', JSON.stringify(code)); } catch (e) { /* ignore */ }
  }

  const api = {
    t, setLang, getLang, detectLang, persistLang,
    LANGUAGES, LANGS, DEFAULT_LANG, register, loadLang,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.I18n_ = api;
})(this);
