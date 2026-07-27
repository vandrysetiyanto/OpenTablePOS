import { getData, setData } from '../storage.js';
import { STORAGE_KEYS } from '../constants.js';
import { getState, setState } from '../store.js';

let sessionCounter = 0;

/** @param {'table'|'board'|null} bindType @param {string|null} bindId @param {string|null} bindLabel @param {'dine_in'|'takeaway'} [orderType] @returns {string} */
export function createSession(bindType, bindId, bindLabel, orderType = 'dine_in') {
  const sessions = getData(STORAGE_KEYS.SESSIONS, {});
  const sessionId = 'TRX-' + Date.now().toString().slice(-6) + '-' + (++sessionCounter);

  sessions[sessionId] = {
    sessionId,
    bindType,
    bindId,
    bindLabel,
    groupLabel: null,
    startTime: new Date().toISOString(),
    orderType,
    paymentMethod: 'cash',
    items: [],
    discountType: 'percent',
    discountValue: 0,
    paidAmount: 0,
    status: 'active'
  };

  setData(STORAGE_KEYS.SESSIONS, sessions);
  return sessionId;
}

/** @param {string} sessionId @returns {import('../constants.js').SessionData|null} */
export function getActiveSession(sessionId) {
  const sessions = getData(STORAGE_KEYS.SESSIONS, {});
  return sessions[sessionId] || null;
}

/** @param {string} bindType @param {string} bindId @returns {import('../constants.js').SessionData[]} */
export function getSessionsByBinding(bindType, bindId) {
  const sessions = getData(STORAGE_KEYS.SESSIONS, {});
  return Object.values(sessions).filter(s =>
    s.bindType === bindType && s.bindId === bindId && s.status === 'active'
  );
}

/** @returns {import('../constants.js').SessionData[]} */
export function getAllActiveSessions() {
  const sessions = getData(STORAGE_KEYS.SESSIONS, {});
  return Object.values(sessions).filter(s => s.status === 'active');
}

/** @param {string} sessionId @param {Partial<import('../constants.js').SessionData>} updates @returns {boolean} */
export function updateSession(sessionId, updates) {
  const sessions = getData(STORAGE_KEYS.SESSIONS, {});
  if (sessions[sessionId]) {
    Object.assign(sessions[sessionId], updates);
    setData(STORAGE_KEYS.SESSIONS, sessions);
    return true;
  }
  return false;
}

/** @param {string} sessionId @param {import('../constants.js').MenuItem} menuItem @returns {boolean} */
export function addItemToSession(sessionId, menuItem) {
  const sessions = getData(STORAGE_KEYS.SESSIONS, {});
  const session = sessions[sessionId];
  if (!session) return false;

  const existingIdx = session.items.findIndex(i => i.id === menuItem.id);
  if (existingIdx >= 0) {
    session.items[existingIdx].qty += 1;
  } else {
    session.items.push({
      id: menuItem.id,
      name: menuItem.name,
      price: menuItem.price,
      qty: 1,
      note: '',
      costPrice: menuItem.costPrice || 0
    });
  }
  setData(STORAGE_KEYS.SESSIONS, sessions);
  return true;
}

/** @param {string} sessionId @param {number} index @param {number} delta @returns {boolean} */
export function updateItemQty(sessionId, index, delta) {
  const sessions = getData(STORAGE_KEYS.SESSIONS, {});
  const session = sessions[sessionId];
  if (!session || !session.items[index]) return false;

  session.items[index].qty += delta;
  if (session.items[index].qty <= 0) {
    session.items.splice(index, 1);
  }
  setData(STORAGE_KEYS.SESSIONS, sessions);
  return true;
}

/** @param {string} sessionId @param {number} index @returns {boolean} */
export function deleteItem(sessionId, index) {
  const sessions = getData(STORAGE_KEYS.SESSIONS, {});
  const session = sessions[sessionId];
  if (!session || !session.items[index]) return false;

  session.items.splice(index, 1);
  setData(STORAGE_KEYS.SESSIONS, sessions);
  return true;
}

/** @param {string} sessionId @param {number} itemIndex @param {string} noteText @returns {boolean} */
export function saveItemNote(sessionId, itemIndex, noteText) {
  const sessions = getData(STORAGE_KEYS.SESSIONS, {});
  const session = sessions[sessionId];
  if (!session || !session.items[itemIndex]) return false;

  session.items[itemIndex].note = noteText;
  setData(STORAGE_KEYS.SESSIONS, sessions);
  return true;
}

/** @param {string} sessionId @param {boolean} [isSplit] @returns {import('../constants.js').HistoryEntry|null} */
export function completeCheckout(sessionId, isSplit = false) {
  const sessions = getData(STORAGE_KEYS.SESSIONS, {});
  const history = getData(STORAGE_KEYS.HISTORY, []);
  const session = sessions[sessionId];

  if (!session) return null;

  const subtotal = session.items.reduce((sum, item) => sum + (item.price * item.qty), 0);
  let discountAmount = session.discountType === 'percent'
    ? (subtotal * (session.discountValue || 0)) / 100
    : (session.discountValue || 0);
  const grandTotal = Math.max(0, subtotal - discountAmount);

  const historyEntry = {
    ...session,
    endTime: new Date().toISOString(),
    subtotal,
    discount: discountAmount,
    grandTotal,
    isSplitBill: isSplit
  };

  history.unshift(historyEntry);
  setData(STORAGE_KEYS.HISTORY, history);

  delete sessions[sessionId];
  setData(STORAGE_KEYS.SESSIONS, sessions);

  return historyEntry;
}

/** @param {import('../constants.js').SessionData} session @returns {number} */
export function getSessionSubtotal(session) {
  return (session.items || []).reduce((sum, item) => sum + (item.price * item.qty), 0);
}

export function calcDiscount(session, subtotal) {
  if (session.discountType === 'percent') {
    return (subtotal * (session.discountValue || 0)) / 100;
  }
  return session.discountValue || 0;
}
