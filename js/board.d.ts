// Type definitions for kanban-board board.js

export interface LogEntry {
  ts: number;
  text: string;
}

export interface Card {
  id: string;
  title: string;
  created: number;
  log: LogEntry[];
  description?: string;
  priority?: string;
  due?: string;
  tags?: string[];
  affects?: string[];
  links?: string[];
}

export interface Column {
  id: string;
  title: string;
  cardIds: string[];
  wip?: number;
}

export interface BoardState {
  columns: Column[];
  cards: { [id: string]: Card };
  nextId: number;
  plannedWipLimit?: number;
}

export interface Meta {
  boards: { id: string; name: string }[];
  activeId: string;
  nextId: number;
}

export interface Patch {
  title?: string;
  description?: string;
  priority?: string;
  due?: string;
  tags?: string | string[];
  affects?: string | string[];
  links?: string | string[];
}

export interface Filter {
  query?: string;
  tag?: string;
  affects?: string;
  priority?: string;
}

export interface DateRange {
  before?: string;
  from?: string;
  to?: string;
  none?: boolean;
}

export interface MatchResult {
  score: number;
  indices: number[];
}

export interface ColumnStats {
  id: string;
  title: string;
  count: number;
  wip: number;
  over: boolean;
}

export interface BoardStats {
  columns: ColumnStats[];
  total: number;
  byPriority: { [priority: string]: number };
  overdue: number;
  donePct: number;
}

export interface ColumnDef {
  id: string;
  title: string;
}

export interface BoardAPI {
  // State creation & manipulation
  createBoard(): BoardState;
  addCard(state: BoardState, title: string, colId?: string): BoardState;
  shiftCard(state: BoardState, cardId: string, delta: number): BoardState;
  moveCard(state: BoardState, cardId: string, toColId: string, index?: number, dueDate?: string): BoardState;
  updateCard(state: BoardState, cardId: string, patch: Patch, opts?: { silent?: boolean }): BoardState;
  deleteCard(state: BoardState, cardId: string): BoardState;
  findColumnIndex(state: BoardState, cardId: string): number;
  isValid(state: any): boolean;
  isOverdue(state: BoardState, cardId: string, today?: string): boolean;
  reviveDueCards(state: BoardState, today: string): BoardState;
  promoteDatedTodoCards(state: BoardState): BoardState;
  normalizeColumnOrder(state: BoardState): BoardState;
  parseTags(text: string): string[];

  // Meta & board switching
  createMeta(name?: string): Meta;
  addBoard(meta: Meta, name: string): Meta;
  renameBoard(meta: Meta, id: string, name: string): Meta;
  removeBoard(meta: Meta, id: string): Meta;
  isValidMeta(meta: any): boolean;
  moveCards(source: BoardState, target: BoardState, ids: string[]): { source: BoardState; target: BoardState } | null;

  // Links
  setLinks(state: BoardState, cardId: string, ids: string[]): BoardState;
  symmetrizeLinks(state: BoardState): BoardState;
  migrateColumnTitles(state: BoardState): BoardState;

  // Search & filters
  fuzzyMatch(query: string, text: string): MatchResult | null;
  matchCard(card: Card, filter?: Filter, dates?: DateRange | null): MatchResult | null;
  allTags(state: BoardState): string[];
  allAffects(state: BoardState): string[];

  // WIP limits & stats
  setWipLimit(state: BoardState, colId: string, n: number): BoardState;
  setPlannedWipLimit(state: BoardState, n: number): BoardState;
  boardStats(state: BoardState, today?: string): BoardStats;

  // Utilities
  isoDate(d: Date): string;

  // Import/export
  exportBoard(name: string, state: BoardState): any;
  importBoard(text: string): { name: string; state: BoardState } | null;

  // Constants
  COLUMNS: ColumnDef[];
  PRIORITIES: string[];
  LOG_LIMIT: number;
}

declare const Board: BoardAPI;
export default Board;
