# Tagwerk

![Tagwerk Screenshot](Tagwerk-Board.png)

[🇬🇧 English](README.md) | [🇩🇪 Deutsch](README.de.md) | [🇫🇷 Français](README.fr.md) | [🇮🇹 Italiano](README.it.md) | [🇵🇱 Polski](README.pl.md) | [🇪🇸 Español](README.es.md) | [🇳🇱 Nederlands](README.nl.md) | [🇨🇿 Čeština](README.cs.md)

---

Test it live: [https://adrianbadertscher.github.io/tagwerk-board/](https://adrianbadertscher.github.io/tagwerk-board/)

Your personal Kanban board. Your data stays on your device. Period.

Tagwerk is a private, local-first Kanban board built entirely with HTML, JavaScript, and CSS — no server, no accounts, no cloud, no build step. Open the files, and it works. Your tasks never leave your machine, which is exactly why it's not built for teams. It's your board, for your work.

## Acknowledgments

- Tagwerk uses the **[JetBrains Mono](https://www.jetbrains.com/lp/mono/)** typeface by JetBrains (SIL Open Font License).
- This project is a fork of [Lewis-P-T/kanban-board](https://github.com/Lewis-P-T/kanban-board) — many thanks for the excellent foundation!

## Why Tagwerk?

Most Kanban tools want your data. They sync it, analyze it, host it, and monetize it. Tagwerk takes the opposite stance: there is nothing to intercept and nothing to leak, because everything runs and is stored locally in your browser. Private by design, not by policy.

If you work alone — a developer, writer, researcher, planner — you don't need a collaboration platform. You need a fast, beautiful board that respects your privacy. That's Tagwerk.

## Features

- **Multiple boards** — create, rename, and delete boards; organize by project or keep an archive board
- **Rich cards** — title, Markdown-rendered description with live preview and formatting toolbar (headings, bold, italic, underline, inline code, code blocks, date markers, lists, task lists, links, images), due date with weekday display (entered in DD.MM.YYYY, or picked from the built-in calendar with a Sunday-first week, red Sundays and bold weekdays), tags, and an "Affects" field with autocomplete suggestions from existing entries (custom values always allowed). The Markdown editor auto-continues checkboxes and bullet points on Enter (an empty list line ends the list), and screenshots can be pasted via Ctrl+V as embedded images — auto-scaled to max 800px, stored locally in localStorage and included in JSON export. A search field in the toolbar lets you find another card by ID or title and insert it as a deep link (`[Title](index.html?detail-id=c42)`). The 📅 button inserts a date marker (`---- DD.MM.YYYY HH:MM ----...`) with the cursor on the next line
- **Priorities with color codes** — every card carries a high / medium / low priority, rendered as a colored stripe inside the card along the left edge (green for low, amber for medium, red for high) — always visible, independent of the date state. Scan a column and see instantly what deserves your attention first — and pick up exactly where you left off weeks later
- **Traceable per-card history** — every card keeps its own change log: what was changed, when, and from what to what — title edits, priority changes, due date moves, tag updates, and column transitions ("Moved: Planning → Done"). The log lives in the card's detail view, newest first, capped at the last 30 entries
- **Multi-select** — tick the checkboxes on several cards at once, then push the whole batch to another board with "Move to board" (e.g. your archive, or a dedicated project board). Fresh IDs on arrival prevent collisions; drag & drop keeps working even while filters hide cards
- **Visible connections** — linked cards are joined by animated threads ("ropes") drawn across the board; hovering a card makes its ropes glow while the others fade
- **Four-column workflow** — To Do (undated inbox), Planning (dated, grouped by date), On Hold (dated parking lane), and Done
- **Date grouping** — cards in Planning and On Hold are grouped under date headers. Planning group headers show `count/limit` and turn red when the per-group WIP limit is exceeded; today's group header is orange in both columns
- **Per-group WIP limit for Planning** — configurable in the Statistics view; applies to every date group in the Planning column
- **Smart date rules** — To Do cards are always undated; entering a date on a To Do card moves it to Planning automatically. Moving a card to On Hold requires a date (the move is rejected otherwise). Dropping an undated card into Planning assigns the drop group's date, or today's date as fallback. Moving a card to To Do clears its date
- **Automatic promotion of stale cards** — on board load, dated To Do cards move to Planning, and any card whose due date has arrived moves into Planning with its due date reset to today, logged in the card's change history
- **Powerful filtering & search** — filter by tag, affects, priority, and due date (overdue, due today, next 7 days, no date, plus a "today or older" checkbox); any active date filter also hides the Done column so finished work stays out of sight. Instant search over titles and descriptions with highlighted matches. Overdue cards get a thick red border ring around the whole card, due-today cards an orange one
- **Bidirectional links** — link cards to each other; both ends stay in sync automatically
- **Undo / redo** — Ctrl+Z / Ctrl+Y (or Ctrl+Shift+Z), session-scoped per board
- **WIP limits** — configurable per column and per date group in Planning, with visual warnings when exceeded
- **Statistics view** — totals, overdue, due today, completion percentage, priority breakdown, bar chart of cards per column, and WIP limit configuration. Two sub-views: **Overview** (default) and **Objects** (interactive map: rectangular cards with `[ID] – Title`, `#tags` and `@affects`, links as lines, drag to reposition, click to open the card. Filter field and color mode (Duration / Tag / Affects) above)
- **Keyboard shortcuts everywhere** — `/` to search, `n` for a new task, `s` for stats, `?` for help, `Ctrl+S` to export
- **Deep links** — share a URL fragment like `index.html?detail-id=c42` to open a specific card directly
- **Drag & drop** — smooth card dragging between and within columns, with a drop indicator; arrow buttons are a touch-friendly alternative
- **Date-based column sorting** — cards with a due date stand at the top of every column, oldest first; undated cards follow in their manual order, and cards sharing the same date keep their manual drag order
- **Light & dark theme** — follows your system preference and can be switched anytime with the toolbar button (choice persists); cards in On Hold and Done are dimmed to recede visually — gray in light mode, darker in dark mode
- **Angular design** — deliberately no rounded corners anywhere: columns, cards, inputs, and buttons are all sharp-edged

## Export & Import

- **Ctrl+S** or the Export button backs up all boards at once as a single timestamped JSON file — consecutive exports never overwrite each other
- Import accepts either a full bundle or a classic single-board export; imports always arrive as new boards, so nothing existing is ever overwritten, and one corrupt entry never sinks the rest of the backup
- The per-card change history travels with every exported and moved card — your audit trail survives the trip
- Deep-link into archived cards any time — hidden is not gone

## 8 Languages

German, English, French, Italian, Polish, Spanish, Dutch, and Czech — auto-detected from your browser, switchable at any time, persisted locally. Even the weekday abbreviations follow the active language.

## Privacy by Design

- No server, no telemetry, no analytics — Tagwerk sends nothing anywhere
- Local storage only — your boards live in your browser's localStorage, on your device
- Validated imports — imported data is sanitized and schema-checked, not blindly trusted
- Zero dependencies — four files, plain HTML/CSS/JS; you can read every line

## Getting Started

No installation. No sign-up. No build process.

- Download or clone this repository
- Open `index.html` in any modern browser
- Create your first card

That's it. Your data is on your device and nowhere else.

### Tech Stack

| Layer | Technology |
| --- | --- |
| Structure | Semantic HTML with `<dialog>` modals |
| Logic | Vanilla JavaScript (ES6+) |
| Styling | Hand-written CSS, custom properties, `prefers-color-scheme` |
| Storage | localStorage (per board, plus board metadata) |
| Dependencies | None |

Works offline, from a local folder, or hosted on any static file server (e.g. GitHub Pages).

## Not for Teams — and Proud of It

Tagwerk is deliberately single-user. No avatars, no mentions, no activity feeds, no notifications fighting for your attention. If you need to collaborate, use a team tool with your team. When it's just you and your work, Tagwerk gives you focus without giving away your data.

> Ships with JetBrains Mono, © The JetBrains Mono Project Authors, SIL Open Font License 1.1 — see `fonts/OFL.txt`

Simple, local, and yours alone. Try Tagwerk today.
