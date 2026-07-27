import { getData, setData, clearAll } from '../storage.js';
import { STORAGE_KEYS, DEFAULT_MENU, DEFAULT_TABLES, DEFAULT_BOARDS, DEFAULT_SETTINGS } from '../constants.js';

export function initData() {
  if (!localStorage.getItem(STORAGE_KEYS.MENU)) setData(STORAGE_KEYS.MENU, DEFAULT_MENU);
  if (!localStorage.getItem(STORAGE_KEYS.TABLES)) setData(STORAGE_KEYS.TABLES, DEFAULT_TABLES);
  if (!localStorage.getItem(STORAGE_KEYS.BOARDS)) setData(STORAGE_KEYS.BOARDS, DEFAULT_BOARDS);
  if (!localStorage.getItem(STORAGE_KEYS.SESSIONS)) setData(STORAGE_KEYS.SESSIONS, {});
  if (!localStorage.getItem(STORAGE_KEYS.HISTORY)) setData(STORAGE_KEYS.HISTORY, []);
  if (!localStorage.getItem(STORAGE_KEYS.SETTINGS)) setData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  if (!localStorage.getItem(STORAGE_KEYS.PIN)) localStorage.setItem(STORAGE_KEYS.PIN, '1234');

  migrateLegacySessions();
  applyDarkMode();
}

function migrateLegacySessions() {
  const sessions = getData(STORAGE_KEYS.SESSIONS, {});
  let migrated = false;

  Object.entries(sessions).forEach(([key, val]) => {
    if (!val.bindType) {
      const newId = val.sessionId || ('TRX-' + Date.now());
      val.bindType = 'table';
      val.bindId = key;
      val.bindLabel = val.tableName || key;
      val.status = val.status || 'active';
      delete sessions[key];
      sessions[newId] = val;
      migrated = true;
    }
  });

  if (migrated) setData(STORAGE_KEYS.SESSIONS, sessions);
}

function applyDarkMode() {
  const settings = getData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  if (settings.darkMode) {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
}

// ── Menu CRUD ──
/** @returns {import('../constants.js').MenuItem[]} */
export function getMenu() {
  return getData(STORAGE_KEYS.MENU, DEFAULT_MENU);
}

/** @param {string} name @param {number} price @param {string} category @param {number} [costPrice] @returns {import('../constants.js').MenuItem[]} */
export function addMenuItem(name, price, category, costPrice = 0) {
  const menu = getMenu();
  menu.push({ id: 'm-' + Date.now(), name, price, category, costPrice });
  setData(STORAGE_KEYS.MENU, menu);
  return menu;
}

/** @param {string} menuId @returns {import('../constants.js').MenuItem[]} */
export function deleteMenuItem(menuId) {
  let menu = getMenu();
  menu = menu.filter(m => m.id !== menuId);
  setData(STORAGE_KEYS.MENU, menu);
  return menu;
}

// ── Tables CRUD ──
/** @returns {import('../constants.js').TableItem[]} */
export function getTables() {
  return getData(STORAGE_KEYS.TABLES, DEFAULT_TABLES);
}

/** @param {string} name @returns {import('../constants.js').TableItem[]} */
export function addTable(name) {
  const tables = getTables();
  tables.push({ id: 't-' + Date.now(), name });
  setData(STORAGE_KEYS.TABLES, tables);
  return tables;
}

// ── Boards CRUD ──
/** @returns {import('../constants.js').BoardItem[]} */
export function getBoards() {
  return getData(STORAGE_KEYS.BOARDS, DEFAULT_BOARDS);
}

/** @returns {import('../constants.js').BoardItem[]} */
export function addBoard() {
  const boards = getBoards();
  const nextNum = boards.length + 1;
  boards.push({
    id: `b${String(nextNum).padStart(2, '0')}`,
    label: String(nextNum).padStart(2, '0'),
    isAvailable: true
  });
  setData(STORAGE_KEYS.BOARDS, boards);
  return boards;
}

// ── History ──
/** @returns {import('../constants.js').HistoryEntry[]} */
export function getHistory() {
  return getData(STORAGE_KEYS.HISTORY, []);
}

// ── Backup / Restore ──
export function exportBackup() {
  return {
    version: '3.0',
    exportDate: new Date().toISOString(),
    menu: getMenu(),
    tables: getTables(),
    boards: getBoards(),
    sessions: getData(STORAGE_KEYS.SESSIONS, {}),
    history: getHistory(),
    settings: getData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS)
  };
}

export function importBackup(data) {
  if (!data.menu || !data.tables) return false;
  setData(STORAGE_KEYS.MENU, data.menu);
  setData(STORAGE_KEYS.TABLES, data.tables);
  setData(STORAGE_KEYS.BOARDS, data.boards || DEFAULT_BOARDS);
  setData(STORAGE_KEYS.SESSIONS, data.sessions || {});
  setData(STORAGE_KEYS.HISTORY, data.history || []);
  setData(STORAGE_KEYS.SETTINGS, data.settings || DEFAULT_SETTINGS);
  return true;
}

export function resetAllData() {
  clearAll();
  initData();
}
