/**
 * @typedef {{ id: string, name: string, price: number, category: string, costPrice: number }} MenuItem
 * @typedef {{ id: string, name: string }} TableItem
 * @typedef {{ id: string, label: string, isAvailable: boolean }} BoardItem
 * @typedef {{ id: string, name: string, price: number, qty: number, note: string, costPrice: number }} SessionItem
 * @typedef {{ sessionId: string, bindType: 'table'|'board'|null, bindId: string|null, bindLabel: string|null, groupLabel: string|null, startTime: string, orderType: 'dine_in'|'takeaway', paymentMethod: string, items: SessionItem[], discountType: 'percent'|'nominal', discountValue: number, paidAmount: number, status: string }} SessionData
 * @typedef {{ endTime: string, subtotal: number, discount: number, grandTotal: number, isSplitBill: boolean }} HistoryMeta
 * @typedef {SessionData & HistoryMeta} HistoryEntry
 * @typedef {{ storeName: string, receiptFooter: string, maxDiscountPercent: number, darkMode: boolean, operationMode: 'table'|'board' }} AppSettings
 * @typedef {{ isOwner: boolean, activeTab: string, currentSessionId: string|null, currentTableId: string|null, historyFilterPeriod: string, selectedCategoryFilter: string, splitBillMode: string, splitPeopleCount: number, splitAssignments: Object<string, number>, splitPaidStatus: Object<string, boolean>, editingItemNoteIdx: number|null, liveTimerInterval: number|null }} AppState
 */

export const STORAGE_KEYS = {
  MENU: 'tom_menu',
  TABLES: 'tom_tables',
  BOARDS: 'tom_boards',
  SESSIONS: 'tom_sessions',
  HISTORY: 'tom_history',
  SETTINGS: 'tom_settings',
  PIN: 'tom_owner_pin',
  MODE: 'tom_operation_mode',
  AUDIT_LOG: 'tom_audit_log'
};

export const DEFAULT_MENU = [
  { id: 'm1', name: 'Ayam Bakar Madu', price: 28000, category: 'Makanan', costPrice: 15000 },
  { id: 'm2', name: 'Nasi Goreng Special', price: 25000, category: 'Makanan', costPrice: 12000 },
  { id: 'm3', name: 'Soto Ayam Kampung', price: 22000, category: 'Makanan', costPrice: 11000 },
  { id: 'm4', name: 'Kentang Goreng', price: 15000, category: 'Lainnya', costPrice: 7000 },
  { id: 'm5', name: 'Es Teh Manis', price: 6000, category: 'Minuman', costPrice: 2000 },
  { id: 'm6', name: 'Jus Alpukat', price: 15000, category: 'Minuman', costPrice: 8000 },
  { id: 'm7', name: 'Kopi Susu Gula Aren', price: 18000, category: 'Minuman', costPrice: 9000 }
];

export const DEFAULT_TABLES = [
  { id: 't1', name: 'Meja 1' }, { id: 't2', name: 'Meja 2' },
  { id: 't3', name: 'Meja 3' }, { id: 't4', name: 'Meja VIP' },
  { id: 't5', name: 'Rooftop A' }, { id: 't6', name: 'Rooftop B' }
];

export const DEFAULT_BOARDS = Array.from({ length: 20 }, (_, i) => ({
  id: `b${String(i + 1).padStart(2, '0')}`,
  label: String(i + 1).padStart(2, '0'),
  isAvailable: true
}));

export const DEFAULT_SETTINGS = {
  storeName: 'Kopi & Resto Senja',
  receiptFooter: 'Terima kasih sudah mampir! Sampai jumpa kembali.',
  maxDiscountPercent: 15,
  darkMode: false,
  operationMode: 'table'
};

export const CATEGORIES = ['Semua', 'Makanan', 'Minuman', 'Lainnya'];
