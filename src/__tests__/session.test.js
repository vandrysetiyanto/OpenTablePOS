import { describe, it, expect, beforeEach, vi } from 'vitest';
import { STORAGE_KEYS, DEFAULT_MENU } from '../constants.js';
import { setData } from '../storage.js';
import {
  createSession, getActiveSession, getAllActiveSessions,
  addItemToSession, updateItemQty, deleteItem, saveItemNote,
  completeCheckout, getSessionSubtotal, calcDiscount, updateSession
} from '../services/session.js';

const menuItem = DEFAULT_MENU[0]; // Ayam Bakar Madu — Rp28.000

beforeEach(() => {
  localStorage.clear();
  setData(STORAGE_KEYS.SESSIONS, {});
  setData(STORAGE_KEYS.HISTORY, []);
});

describe('createSession', () => {
  it('creates a session with dine_in default', () => {
    const sid = createSession('table', 't1', 'Meja 1');
    expect(sid).toMatch(/^TRX-/);
    const session = getActiveSession(sid);
    expect(session.bindType).toBe('table');
    expect(session.bindId).toBe('t1');
    expect(session.bindLabel).toBe('Meja 1');
    expect(session.orderType).toBe('dine_in');
    expect(session.items).toEqual([]);
    expect(session.status).toBe('active');
  });

  it('creates takeaway session', () => {
    const sid = createSession(null, null, 'TAKEAWAY', 'takeaway');
    const session = getActiveSession(sid);
    expect(session.orderType).toBe('takeaway');
    expect(session.bindType).toBeNull();
  });
});

describe('addItemToSession', () => {
  it('adds first item with qty=1', () => {
    const sid = createSession('table', 't1', 'Meja 1');
    addItemToSession(sid, menuItem);
    const session = getActiveSession(sid);
    expect(session.items).toHaveLength(1);
    expect(session.items[0].name).toBe('Ayam Bakar Madu');
    expect(session.items[0].qty).toBe(1);
    expect(session.items[0].price).toBe(28000);
  });

  it('increments qty if item already exists', () => {
    const sid = createSession('table', 't1', 'Meja 1');
    addItemToSession(sid, menuItem);
    addItemToSession(sid, menuItem);
    const session = getActiveSession(sid);
    expect(session.items).toHaveLength(1);
    expect(session.items[0].qty).toBe(2);
  });

  it('propagates costPrice from menu item to session item', () => {
    const sid = createSession('table', 't1', 'Meja 1');
    addItemToSession(sid, menuItem);
    const session = getActiveSession(sid);
    expect(session.items[0].costPrice).toBe(15000);
  });

  it('returns false for invalid session', () => {
    const result = addItemToSession('invalid', menuItem);
    expect(result).toBe(false);
  });
});

describe('updateItemQty', () => {
  it('increases qty by delta', () => {
    const sid = createSession('table', 't1', 'Meja 1');
    addItemToSession(sid, menuItem);
    updateItemQty(sid, 0, 2);
    expect(getActiveSession(sid).items[0].qty).toBe(3);
  });

  it('removes item when qty drops to 0', () => {
    const sid = createSession('table', 't1', 'Meja 1');
    addItemToSession(sid, menuItem);
    updateItemQty(sid, 0, -1);
    expect(getActiveSession(sid).items).toHaveLength(0);
  });
});

describe('deleteItem', () => {
  it('removes item at index', () => {
    const sid = createSession('table', 't1', 'Meja 1');
    addItemToSession(sid, menuItem);
    deleteItem(sid, 0);
    expect(getActiveSession(sid).items).toHaveLength(0);
  });
});

describe('saveItemNote', () => {
  it('saves note on item', () => {
    const sid = createSession('table', 't1', 'Meja 1');
    addItemToSession(sid, menuItem);
    saveItemNote(sid, 0, 'Pedas level 2');
    expect(getActiveSession(sid).items[0].note).toBe('Pedas level 2');
  });
});

describe('getSessionSubtotal', () => {
  it('sums item prices', () => {
    const sid = createSession('table', 't1', 'Meja 1');
    addItemToSession(sid, DEFAULT_MENU[0]); // 28000
    addItemToSession(sid, DEFAULT_MENU[4]); // 6000
    addItemToSession(sid, DEFAULT_MENU[0]); // +28000
    const session = getActiveSession(sid);
    expect(getSessionSubtotal(session)).toBe(62000);
  });
});

describe('calcDiscount', () => {
  it('calculates percentage discount', () => {
    const sid = createSession('table', 't1', 'Meja 1');
    addItemToSession(sid, menuItem); // 28000
    updateSession(sid, { discountType: 'percent', discountValue: 10 });
    const session = getActiveSession(sid);
    expect(calcDiscount(session, getSessionSubtotal(session))).toBe(2800);
  });

  it('calculates nominal discount', () => {
    const sid = createSession('table', 't1', 'Meja 1');
    addItemToSession(sid, menuItem);
    updateSession(sid, { discountType: 'nominal', discountValue: 5000 });
    const session = getActiveSession(sid);
    expect(calcDiscount(session, getSessionSubtotal(session))).toBe(5000);
  });
});

describe('getAllActiveSessions', () => {
  it('returns active sessions', () => {
    vi.useFakeTimers();
    const s1 = createSession('table', 't1', 'Meja 1');
    vi.advanceTimersByTime(1);
    const s2 = createSession('table', 't2', 'Meja 2');
    expect(getAllActiveSessions()).toHaveLength(2);
    vi.useRealTimers();
  });
});

describe('completeCheckout', () => {
  it('moves session to history and deletes from active', () => {
    const sid = createSession('table', 't1', 'Meja 1');
    addItemToSession(sid, menuItem); // 28000
    addItemToSession(sid, DEFAULT_MENU[4]); // 6000 = total 34000

    const entry = completeCheckout(sid);

    expect(entry).not.toBeNull();
    expect(entry.grandTotal).toBe(34000);
    expect(entry.subtotal).toBe(34000);
    expect(entry.discount).toBe(0);
    expect(entry.isSplitBill).toBe(false);
    expect(entry.endTime).toBeTruthy();

    // Should be removed from active sessions
    expect(getActiveSession(sid)).toBeNull();

    // Should be in history
    const history = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY));
    expect(history).toHaveLength(1);
    expect(history[0].sessionId).toBe(sid);
  });

  it('applies discount on checkout', () => {
    const sid = createSession('table', 't1', 'Meja 1');
    addItemToSession(sid, menuItem); // 28000
    updateSession(sid, { discountType: 'percent', discountValue: 10 });
    const entry = completeCheckout(sid, true);
    expect(entry.grandTotal).toBe(25200); // 28000 - 2800
    expect(entry.discount).toBe(2800);
    expect(entry.isSplitBill).toBe(true);
  });
});

describe('updateSession', () => {
  it('partially updates session fields', () => {
    const sid = createSession('table', 't1', 'Meja 1');
    updateSession(sid, { orderType: 'takeaway', paymentMethod: 'qris' });
    const session = getActiveSession(sid);
    expect(session.orderType).toBe('takeaway');
    expect(session.paymentMethod).toBe('qris');
  });
});
