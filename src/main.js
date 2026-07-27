import { getState, setState } from './store.js';
import { getData } from './storage.js';
import { STORAGE_KEYS, DEFAULT_SETTINGS } from './constants.js';
import { initData, getMenu, addTable } from './services/data.js';
import { verifyPin, toggleOwnerMode, saveNewPin, updateOwnerUI, isDefaultPin } from './services/auth.js';
import { createSession, getActiveSession, addItemToSession, updateItemQty, deleteItem, completeCheckout, updateSession, getSessionSubtotal, calcDiscount, getAllActiveSessions } from './services/session.js';
import { logAudit } from './services/audit.js';

import { showToast } from './components/toast.js';
import { openPinModal, closePinModal, openChangePinModal, closeChangePinModal, openNoteModal, closeNoteModal, handleSaveItemNote, openReceiptModal, closeReceiptModal, openKitchenModal, closeKitchenModal, showConfirmModal, showPromptModal } from './components/modals.js';
import { changeSplitPeopleCount, setSplitMode, assignCustomSplitItem, toggleSplitPaid, resetSplitState, loadSplitState } from './components/split.js';
import { renderTablesGridView } from './views/tables.js';
import { renderBoardsGridView, autoAssignBoard, filterBoardGrid, goToBoardSearch } from './views/boards.js';
import { renderTableDetailView, renderSessionDetailView, filterMenuGrid, partialUpdateSessionView } from './views/detail.js';
import { renderBillingView, renderSplitBillView } from './views/billing.js';
import { renderMenuView, handlePromptAddMenuItem, handleDeleteMenuItem } from './views/menu.js';
import { renderHistoryView, setHistoryFilter, handleExportCSV } from './views/history.js';
import { renderSettingsView, handleSaveSettings, handleToggleDarkMode, handleExportBackup, handleImportJSON, handleResetAllData } from './views/settings.js';
import { exportHistoryCSV } from './utils/csv.js';
import { printDirect, captureElementAsImage, shareText, buildKitchenText, buildReceiptText } from './utils/print.js';
import { connectPrinter, disconnectPrinter, printViaBluetooth, printViaBrowser } from './services/printer.js';

// ───────────────────────────────────────────────
// Expose all functions to window for inline onclick
// ───────────────────────────────────────────────
function expose(fn) {
  Object.entries(fn).forEach(([name, func]) => { window[name] = func; });
}

// ── AUTH ──
window.toggleOwnerMode = () => {
  const result = toggleOwnerMode();
  if (result === 'logged_out') {
    logAudit('owner_logout', 'Owner mode dinonaktifkan');
    updateOwnerUI();
    showToast('Kembali ke Mode Kasir', '👤');
    renderView();
  } else {
    openPinModal();
  }
};
window.verifyPin = async () => {
  const input = document.getElementById('pin-input').value;
  try {
    const ok = await verifyPin(input);
    if (ok) {
      closePinModal();
      updateOwnerUI();
      logAudit('owner_login', 'Akses owner diberikan');
      const defaultPin = await isDefaultPin();
      if (defaultPin) {
        showToast('⚠️ PIN masih default! Segera ganti.', '🔑');
        openChangePinModal();
      } else {
        showToast('Akses Owner Diberikan', '🔓');
      }
      renderView();
    }
  } catch (err) {
    showToast(err.message || 'PIN Salah!', '❌');
  }
};
window.showConfirmModal = showConfirmModal;
window.showPromptModal = showPromptModal;
window.closePinModal = closePinModal;
window.openChangePinModal = openChangePinModal;
window.closeChangePinModal = closeChangePinModal;
window.saveNewPin = async () => {
  const pin = document.getElementById('new-pin-input').value.trim();
  const ok = await saveNewPin(pin);
  if (ok) {
    closeChangePinModal();
    logAudit('pin_change', 'PIN owner berhasil diperbarui');
    showToast('PIN Owner berhasil diperbarui!', '🔑');
  } else {
    showToast('PIN minimal 4 angka', '⚠️');
  }
};

// ── NAVIGATION ──
window.switchTab = (tabName) => {
  setState({ activeTab: tabName, currentSessionId: null, currentTableId: null });
  document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.classList.remove('text-indigo-600', 'dark:text-indigo-400');
    btn.classList.add('text-gray-500', 'dark:text-gray-400');
  });
  const activeBtn = document.getElementById(`nav-btn-${tabName}`);
  if (activeBtn) {
    activeBtn.classList.remove('text-gray-500', 'dark:text-gray-400');
    activeBtn.classList.add('text-indigo-600', 'dark:text-indigo-400');
  }
  renderView();
};

window.renderView = renderView;

// ── MODE ROUTING ──
const FALLBACK_ERROR_HTML = `
  <div class="bg-red-50 dark:bg-red-950/30 rounded-3xl p-6 text-center border border-red-200 dark:border-red-800 shadow-sm my-8">
    <div class="w-14 h-14 rounded-full bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto mb-3 text-2xl">⚠️</div>
    <h2 class="font-bold text-base text-red-800 dark:text-red-200 mb-1">Terjadi Kesalahan</h2>
    <p class="text-xs text-red-600 dark:text-red-300 mb-4" id="error-detail">Silakan coba refresh halaman.</p>
    <button onclick="location.reload()" class="px-5 py-2.5 bg-red-600 text-white rounded-xl text-xs font-bold">Refresh Halaman</button>
  </div>
`;

function safeRender(fn, ...args) {
  try {
    const result = fn(...args);
    if (result instanceof Promise) {
      result.catch(err => {
        console.error('[SafeRender]', err);
        const viewport = document.getElementById('app-viewport');
        document.getElementById('error-detail').innerText = err.message || 'Error tidak diketahui';
        viewport.innerHTML = FALLBACK_ERROR_HTML;
      });
    }
    return result;
  } catch (err) {
    console.error('[SafeRender]', err);
    const viewport = document.getElementById('app-viewport');
    document.getElementById('error-detail').innerText = err.message || 'Error tidak diketahui';
    viewport.innerHTML = FALLBACK_ERROR_HTML;
  }
}

function getHashFromState() {
  const { activeTab, currentSessionId, currentTableId } = getState();
  if (currentSessionId) return `session/${currentSessionId}`;
  if (currentTableId) return `tables/${currentTableId}`;
  return activeTab;
}

function syncHashFromState() {
  const hash = getHashFromState();
  const current = location.hash.replace(/^#\//, '');
  if (current !== hash) {
    history.replaceState(null, '', `#/${hash}`);
  }
}

function applyHashToState() {
  const hash = location.hash.replace(/^#\//, '');
  if (!hash) return;
  const parts = hash.split('/');
  const page = parts[0];
  const id = parts[1];
  if (page === 'session' && id) {
    setState({ currentSessionId: id, currentTableId: null, activeTab: 'tables' });
  } else if (page === 'tables' && id) {
    setState({ currentTableId: id, currentSessionId: null, activeTab: 'tables' });
  } else if (['tables', 'menu', 'history', 'settings'].includes(page)) {
    setState({ currentSessionId: null, currentTableId: null, activeTab: page });
  }
}

function renderView() {
  try {
    const settings = getData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
    const mode = settings.operationMode || 'table';
    const viewport = document.getElementById('app-viewport');

    if (!viewport) return;

    // Clear live timer
    if (getState().liveTimerInterval) {
      clearInterval(getState().liveTimerInterval);
      setState({ liveTimerInterval: null });
    }

    // Update header
    const headerEl = document.getElementById('header-store-name');
    if (headerEl) headerEl.innerText = settings.storeName || 'Order Manager';

    const { activeTab, currentSessionId, currentTableId } = getState();

    // If viewing a session directly
    if (currentSessionId) {
      const session = getActiveSession(currentSessionId);
      if (session) {
        safeRender(renderSessionDetailView, viewport, session);
      } else {
        setState({ currentSessionId: null, currentTableId: null });
        renderView();
      }
      syncHashFromState();
      return;
    }

    // If viewing a table groups
    if (currentTableId) {
      safeRender(renderTableDetailView, viewport);
      syncHashFromState();
      return;
    }

    switch (activeTab) {
      case 'tables':
        if (mode === 'board') {
          safeRender(renderBoardsGridView, viewport);
        } else {
          safeRender(renderTablesGridView, viewport);
        }
        break;
      case 'menu':
        safeRender(renderMenuView, viewport);
        break;
      case 'history':
        safeRender(renderHistoryView, viewport);
        break;
      case 'settings':
        safeRender(renderSettingsView, viewport);
        break;
      default:
        safeRender(renderTablesGridView, viewport);
    }
    syncHashFromState();
  } catch (err) {
    console.error('[renderView]', err);
    const viewport = document.getElementById('app-viewport');
    document.getElementById('error-detail').innerText = err.message || 'Error tidak diketahui';
    if (viewport) viewport.innerHTML = FALLBACK_ERROR_HTML;
  }
}

// ── TAKEAWAY / QUICK ORDER ──
window.startTakeaway = () => {
  const sid = createSession(null, null, 'TAKEAWAY', 'takeaway');
  setState({ currentSessionId: sid, currentTableId: null });
  showToast('Mode Bungkus — langsung order', '🥡');
  renderView();
};

// ── TABLE / BOARD NAVIGATION ──
window.openTableDetail = (tableId) => {
  setState({ currentTableId: tableId, currentSessionId: null });
  renderView();
};
window.backToTables = () => {
  setState({ currentTableId: null, currentSessionId: null });
  renderView();
}; // renderView calls syncHashFromState
window.backToDetail = () => {
  const { currentTableId } = getState();
  setState({ currentSessionId: null });
  if (currentTableId) {
    renderTableDetailView(document.getElementById('app-viewport'));
    syncHashFromState();
  } else {
    renderView();
  }
};
window.openBoardDetail = (boardId) => {
  const sessions = getAllActiveSessions().filter(s => s.bindType === 'board' && s.bindId === boardId);
  if (sessions.length > 0) {
    setState({ currentSessionId: sessions[0].sessionId });
  } else {
    const sid = createSession('board', boardId, boardId);
    setState({ currentSessionId: sid });
    showToast(`Papan #${boardId} siap`, '🎲');
  }
  renderView();
};
window.openSessionDetail = (sessionId) => {
  setState({ currentSessionId: sessionId, currentTableId: null });
  renderView();
};
window.autoAssignBoard = autoAssignBoard;
window.filterBoardGrid = filterBoardGrid;
window.goToBoardSearch = goToBoardSearch;

// ── TABLE GROUP (multi-group per table) ──
window.createNewTableGroup = (tableId) => {
  const tables = getData(STORAGE_KEYS.TABLES, []);
  const table = tables.find(t => t.id === tableId);
  if (!table) return;
  const sid = createSession('table', tableId, table.name);
  setState({ currentSessionId: sid, currentTableId: tableId });
  renderView();
};

// ── SESSION ACTIONS ──
window.setSessionOrderType = (sessionId, type) => {
  updateSession(sessionId, { orderType: type });
  haptic();
  showToast(`Tipe: ${type === 'dine_in' ? 'Makan di Tempat' : 'Bungkus'}`, '📌');
  // Update order type button styles directly via DOM
  const container = document.getElementById('order-type-buttons');
  if (container) {
    const btns = container.querySelectorAll('button');
    if (btns.length >= 2) {
      const isDineIn = type === 'dine_in';
      btns[0].className = `py-2 rounded-xl text-xs font-bold transition-all ${isDineIn ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 dark:text-gray-400'}`;
      btns[1].className = `py-2 rounded-xl text-xs font-bold transition-all ${!isDineIn ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 dark:text-gray-400'}`;
    }
  }
  partialUpdateSessionView(sessionId);
};
function haptic() { if (navigator.vibrate) navigator.vibrate(8); }

window.addMenuToSession = (sessionId, menuId) => {
  const menuList = getMenu();
  const menuObj = menuList.find(m => m.id === menuId);
  if (!menuObj) return;
  if (addItemToSession(sessionId, menuObj)) {
    haptic();
    showToast(`+1 ${menuObj.name}`, '🛒');
  }
  partialUpdateSessionView(sessionId);
};
window.updateQty = (sessionId, index, delta) => {
  updateItemQty(sessionId, index, delta);
  haptic();
  partialUpdateSessionView(sessionId);
};
window.deleteItem = (sessionId, index) => {
  deleteItem(sessionId, index);
  haptic();
  partialUpdateSessionView(sessionId);
};
window.filterMenuGridFromSearch = (sessionId) => {
  filterMenuGrid(sessionId);
};
window.selectCategoryFilter = (cat) => {
  setState({ selectedCategoryFilter: cat });
  const { currentSessionId } = getState();
  if (currentSessionId) filterMenuGrid(currentSessionId);
};
window.openNoteModal = openNoteModal;
window.closeNoteModal = closeNoteModal;
window.saveItemNote = () => {
  handleSaveItemNote(getState().currentSessionId);
  const { currentSessionId } = getState();
  if (currentSessionId) partialUpdateSessionView(currentSessionId);
};

// ── KITCHEN ──
window.openKitchenModal = (sessionId) => {
  const session = getActiveSession(sessionId);
  openKitchenModal(session);
};
window.closeKitchenModal = closeKitchenModal;
window.shareKitchenText = () => {
  const session = getActiveSession(getState().currentSessionId);
  if (!session) return;
  const text = buildKitchenText(session);
  const result = shareText('Tiket Dapur', text);
  if (result === 'clipboard') showToast('Teks tiket dapur disalin!', '📋');
};
window.shareReceiptText = () => {
  const storeName = document.getElementById('rec-store-name').innerText;
  const tableLabel = document.getElementById('rec-table-name').innerText;
  const total = document.getElementById('rec-total').innerText;
  const text = buildReceiptText(storeName, tableLabel, total);
  const result = shareText('Struk Pembayaran', text);
  if (result === 'clipboard') showToast('Teks struk disalin', '📋');
};
window.printDirectThermal = printDirect;
window.captureReceiptImage = (cardId) => {
  showToast('Membuat gambar...', '⏳');
  captureElementAsImage(cardId);
};
window.printBluetoothReceipt = () => {
  const sid = getState().currentSessionId;
  if (!sid) return showToast('Tidak ada sesi aktif', '⚠️');
  printViaBluetooth(sid).then(result => {
    if (result.success) {
      showToast('Cetak Bluetooth berhasil', '🖨️');
    } else if (result.fallback) {
      showToast(result.error + ' — Gunakan tombol Cetak', '⚠️');
    } else {
      showToast(result.error, '❌');
    }
  });
};
window.connectBluetoothPrinter = async () => {
  const result = await connectPrinter();
  if (result.success) {
    showToast(`Terhubung ke ${result.name}`, '🔵');
    renderView();
  } else if (result.error !== 'Tidak ada printer dipilih') {
    showToast(result.error, '❌');
  }
};
window.disconnectBluetoothPrinter = async () => {
  await disconnectPrinter();
  showToast('Printer diputuskan', '🔌');
  renderView();
};

// ── BILLING ──
window.openPayment = (sessionId) => {
  setState({ currentSessionId: sessionId });
  renderBillingView(document.getElementById('app-viewport'), sessionId);
};
window.openReceiptModal = openReceiptModal;
window.closeReceiptModal = closeReceiptModal;
window.setPaymentMethod = (sessionId, method) => {
  const session = getActiveSession(sessionId);
  if (!session) return;
  const subtotal = getSessionSubtotal(session);
  const discountAmount = calcDiscount(session, subtotal);
  const grandTotal = Math.max(0, subtotal - discountAmount);

  const updates = { paymentMethod: method };
  if (method === 'qris' || method === 'transfer') {
    updates.paidAmount = grandTotal;
  }
  updateSession(sessionId, updates);
  window.openPayment(sessionId);
};
window.updateDiscountSetting = (sessionId) => {
  const settings = getData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  const session = getActiveSession(sessionId);
  if (!session) return;

  const type = document.getElementById('discount-type-select').value;
  const valInput = parseFloat(document.getElementById('discount-value-input').value) || 0;
  const warningEl = document.getElementById('discount-warning-msg');
  const subtotal = getSessionSubtotal(session);
  const maxPercent = settings.maxDiscountPercent || 0;

  let isExceeded = false;
  if (type === 'percent') {
    if (valInput > maxPercent) isExceeded = true;
  } else {
    const equivPercent = (valInput / (subtotal || 1)) * 100;
    if (equivPercent > maxPercent) isExceeded = true;
  }

  if (isExceeded) {
    warningEl.innerText = `Diskon melebihi batas! Maksimal ${maxPercent}%.`;
    warningEl.classList.remove('hidden');
    updateSession(sessionId, { discountValue: 0 });
  } else {
    warningEl.classList.add('hidden');
    updateSession(sessionId, { discountType: type, discountValue: Math.max(0, valInput) });
  }
  window.openPayment(sessionId);
};
window.updatePaidAmount = (sessionId) => {
  const val = parseFloat(document.getElementById('paid-amount-input').value) || 0;
  updateSession(sessionId, { paidAmount: Math.max(0, val) });
  window.openPayment(sessionId);
};
window.setQuickCash = (sessionId, amount) => {
  updateSession(sessionId, { paidAmount: amount });
  window.openPayment(sessionId);
};
window.completeCheckout = (sessionId) => {
  const entry = completeCheckout(sessionId);
  if (entry) {
    resetSplitState();
    closeReceiptModal();
    logAudit('checkout_complete', `Sesi ${entry.bindLabel || entry.sessionId} — ${entry.grandTotal}`);
    showToast(`Sesi ${entry.bindLabel || 'Order'} selesai!`, '🎉');
    setState({ currentSessionId: null, currentTableId: null });
    renderView();
  }
};
window.completeSplitCheckout = () => {
  const { currentSessionId } = getState();
  if (currentSessionId) {
    const entry = completeCheckout(currentSessionId, true);
    if (entry) {
      resetSplitState();
      showToast('Split bill selesai!', '✂️');
      setState({ currentSessionId: null, currentTableId: null });
      renderView();
    }
  }
};

// ── SPLIT BILL ──
window.openSplitBillView = (sessionId) => {
  setState({ currentSessionId: sessionId });
  loadSplitState(sessionId);
  renderSplitBillView(document.getElementById('app-viewport'), sessionId);
};
window.changeSplitPeopleCount = changeSplitPeopleCount;
window.setSplitMode = setSplitMode;
window.assignCustomSplitItem = assignCustomSplitItem;
window.toggleSplitPaid = toggleSplitPaid;

// ── MENU ──
window.promptAddMenuItem = async () => {
  await handlePromptAddMenuItem();
  renderView();
};
window.deleteMenuItem = async (menuId) => {
  await handleDeleteMenuItem(menuId);
  renderView();
};

// ── TABLES ──
window.promptAddTable = async () => {
  const name = await window.showPromptModal('Tambah Meja', 'Nama/Nomor Meja Baru:');
  if (!name || !name.trim()) return;
  addTable(name.trim());
  logAudit('table_add', `Meja baru: ${name.trim()}`);
  showToast('Meja berhasil ditambahkan', '✅');
  renderView();
};

// ── HISTORY ──
window.setHistoryFilter = (period) => {
  setHistoryFilter(period);
  renderView();
};
window.exportHistoryCSV = () => {
  handleExportCSV();
};

// ── SETTINGS ──
window.saveSettings = () => {
  handleSaveSettings();
  renderView();
};
window.resetAllData = async () => {
  await handleResetAllData();
  renderView();
};
window.toggleDarkMode = () => {
  handleToggleDarkMode();
  renderView();
};
window.exportBackup = handleExportBackup;
window.triggerImportJSON = () => {
  document.getElementById('import-json-file').click();
};
window.handleImportJSON = handleImportJSON;

// ── HASH ROUTING (R7) ──
window.addEventListener('hashchange', () => {
  applyHashToState();
  renderView();
});

// ── SWIPE GESTURE (R15) ──
let swipeStartX = 0;
let swipeStartY = 0;
let swipeStartTime = 0;

document.addEventListener('touchstart', (e) => {
  swipeStartX = e.changedTouches[0].screenX;
  swipeStartY = e.changedTouches[0].screenY;
  swipeStartTime = Date.now();
}, { passive: true });

document.addEventListener('touchend', (e) => {
  const { currentSessionId, currentTableId, activeTab } = getState();
  // Only activate on detail/session views — not on main tabs
  if (!currentSessionId && !currentTableId) return;
  // Only left-to-right swipe (going back)
  const dx = e.changedTouches[0].screenX - swipeStartX;
  const dy = e.changedTouches[0].screenY - swipeStartY;
  const dt = Date.now() - swipeStartTime;
  if (dx > 60 && Math.abs(dy) < 80 && dt < 350) {
    if (currentSessionId) {
      window.backToDetail();
    } else if (currentTableId) {
      window.backToTables();
    }
  }
}, { passive: true });

// ── ENTRY POINT ──
window.onload = function () {
  initData();
  updateOwnerUI();
  applyHashToState();
  renderView();
};
