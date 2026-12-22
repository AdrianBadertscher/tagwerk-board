# Tagwerk Board – Working Instructions

## 1. Project Overview
Tagwerk is an **offline-first Kanban board** built with plain HTML, CSS, and JavaScript. No server, no accounts, no build step required. Open `index.html` in any modern browser to start. All data is stored in `localStorage` on the client.

## 2. File Structure
```
./
├── index.html          # Main entry point (loads all scripts, CSP meta tag)
├── style.css           # Global styles (light/dark themes, group headers, cards)
├── README.md           # Project description (English)
├── README.de.md        # Project description (German)
├── README.fr.md        # Project description (French)
├── README.it.md        # Project description (Italian)
├── README.pl.md        # Project description (Polish)
├── README.es.md        # Project description (Spanish)
├── README.nl.md        # Project description (Dutch)
├── README.cs.md        # Project description (Czech)
├── instruction.md      # This file
├── favicon.ico
├── Tagwerk-Board.png
├── js/
│   ├── i18n.js         # Internationalization (8 languages, UMD)
│   ├── board.js        # Core board state logic — pure functions (UMD)
│   ├── history.js      # Undo/redo history (UMD)
│   ├── script.js       # Main application: DOM, rendering, event handling
│   └── board.d.ts      # TypeScript type definitions for board.js
├── doc/                # Module documentation (.desc files)
└── work/
    ├── IMPROVEMENTS.md # Planned improvements
    ├── changes-log.txt # Log of changes
    └── SITUATION-PLAN.md
```

## 2.1 Current Architecture

| File | Role |
|------|------|
| `js/board.js` | Pure board state logic. Immutable updates, no DOM. Works in browser (`window.Board`) and Node (`module.exports`). |
| `js/history.js` | Undo/redo over immutable snapshots. Reference-equality no-op detection. |
| `js/i18n.js` | Translation catalogs for 8 languages. German is the fallback. `%s` placeholders. |
| `js/script.js` | Monolithic UI layer: rendering, drag & drop, SVG ropes, markdown, calendar picker, link picker, import/export, keyboard shortcuts, stats. |

## 3. Column Model & Date Rules

Four columns (IDs are stable, titles can change via migration):

| ID | Title | Date Rule |
|----|-------|-----------|
| `waiting` | On Hold | Must have a due date (move rejected otherwise) |
| `todo` | To Do | Must be undated (cleared on move-in, auto-promoted if dated) |
| `doing` | Planning | Has a due date (assigned from drop group or today) |
| `done` | Done | Any |

**Date rules enforced in `board.js`:**
- `moveCard` / `shiftCard` to `todo` → due date cleared
- `moveCard` / `shiftCard` to `waiting` → rejected if no due date
- `moveCard` to `doing` without date → `dueDate` param assigned (drop group date or today)
- `shiftCard` to `doing` without date → today's date assigned
- `promoteDatedTodoCards` → on board load, dated `todo` cards move to `doing`
- `reviveDueCards` → on board load, cards with due date ≤ today move to `doing` (re-dated to today)
- Entering a date on a `todo` card via the detail form → card moves to `doing`

**Grouping:** Cards in `doing` and `waiting` are grouped under date headers in the render. `doing` group headers show `count/limit` (per-group WIP limit, configurable in Stats) and turn red when exceeded. Today's group header is orange in both columns.

## 4. Running the Application
1. Open `index.html` in a browser (Chrome, Firefox, Edge, Safari).
2. No server needed; all data is stored in `localStorage` on the client.
3. Use keyboard shortcuts or the UI to interact.

## 5. Development Setup
- **No npm or build tools.** The project is a static site.
- Edit `.js`, `.html`, `.css` files locally and refresh the browser.
- `board.js`, `history.js`, `i18n.js` use the UMD pattern — they work in both browser and Node (for testing).

## 6. Testing
- **No test files exist yet.**
- `board.js`, `history.js`, `i18n.js` are Node-compatible (UMD) — unit tests can `require()` them directly.
- Recommended: Jest for unit tests, Playwright for integration tests.

## 7. Security
1. **CSP** — meta tag in `index.html` restricts scripts, styles, images, and connections.
2. **Markdown** — `mdToHtml` in `script.js` escapes HTML entities before generating markup. Hand-rolled parser — consider DOMPurify for defense in depth.
3. **Imports** — `importBoard` validates card IDs, sanitizes log entries, and re-validates through `updateCard`.
4. **localStorage** — quota errors surface an alert to the user.

## 8. Internationalization (i18n)
- 8 languages in `i18n.js`: de (default/fallback), en, fr, it, pl, es, nl, cs.
- Missing keys fall back to German, then to the key itself.
- Add a language: add catalog to `LANGS`, register in `LANGUAGES`.

## 9. Export / Import
- **Export**: `Ctrl+S` or Export button backs up all boards as a timestamped JSON bundle.
- **Import**: Supports full bundle (`kanban-bundle`) or classic single-board export. Imports always create new boards.
- `plannedWipLimit` is preserved across export/import.

## 10. Known Open Items
| Category | Status | Details |
|----------|--------|---------|
| Testing | **Open** | No unit or integration tests |
| Build System | **Open** | No `package.json` or build scripts |
| Performance | **Open** | Full DOM rebuild per render, no virtual scrolling |
| i18n | **Open** | Translations loaded upfront (no code splitting) |
| Security | **Partial** | CSP added; DOMPurify not yet integrated |
| doc/ | **Stale** | `.desc` files reference deleted modules (ui.js, detail.js, etc.) |

## 11. How to Contribute
1. Read `work/IMPROVEMENTS.md` for prioritized tasks.
2. Keep `board.js` pure (no DOM) — UI logic belongs in `script.js`.
3. Log changes in `work/changes-log.txt`.
4. Update documentation when adding features.
