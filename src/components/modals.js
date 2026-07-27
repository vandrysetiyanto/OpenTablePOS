import { getState, setState } from '../store.js';
import { getData } from '../storage.js';
import { STORAGE_KEYS, DEFAULT_SETTINGS } from '../constants.js';
import { escapeHtml, formatRp, formatDateTime } from '../format.js';
import { getSessionSubtotal, calcDiscount, saveItemNote } from '../services/session.js';
import { showToast } from './toast.js';

function formatBindingLabel(session) {
  const label = session.bindLabel || session.tableName || '-';
  if (session.bindType === 'board') return `PAPAN #${label}`;
  if (session.orderType === 'takeaway' || !session.bindType) return 'TAKEAWAY';
  return label.toUpperCase();
}

// ── PIN Modal ──
/** @returns {void} */
export function openPinModal() {
  document.getElementById('pin-input').value = '';
  document.getElementById('pin-modal').classList.remove('hidden');
  document.getElementById('pin-input').focus();
}

/** @returns {void} */
export function closePinModal() {
  document.getElementById('pin-modal').classList.add('hidden');
  if (document.activeElement) document.activeElement.blur();
}

// ── Change PIN Modal ──
/** @returns {void} */
export function openChangePinModal() {
  document.getElementById('new-pin-input').value = '';
  document.getElementById('change-pin-modal').classList.remove('hidden');
}

/** @returns {void} */
export function closeChangePinModal() {
  document.getElementById('change-pin-modal').classList.add('hidden');
  if (document.activeElement) document.activeElement.blur();
}

// ── Note Modal ──
/** @param {string} sessionId @param {number} itemIndex */
export function openNoteModal(sessionId, itemIndex) {
  const sessions = getData(STORAGE_KEYS.SESSIONS, {});
  const session = sessions[sessionId];
  if (!session || !session.items[itemIndex]) return;

  setState({ editingItemNoteIdx: itemIndex });
  document.getElementById('note-item-title').innerText = session.items[itemIndex].name;
  document.getElementById('note-input').value = session.items[itemIndex].note || '';
  document.getElementById('note-modal').classList.remove('hidden');
}

/** @returns {void} */
export function closeNoteModal() {
  document.getElementById('note-modal').classList.add('hidden');
  setState({ editingItemNoteIdx: null });
  if (document.activeElement) document.activeElement.blur();
}

/** @param {string} sessionId */
export function handleSaveItemNote(sessionId) {
  const { editingItemNoteIdx } = getState();
  if (editingItemNoteIdx === null || !sessionId) return;

  const noteText = document.getElementById('note-input').value.trim();
  if (saveItemNote(sessionId, editingItemNoteIdx, noteText)) {
    showToast('Catatan disimpan', '📝');
  }
  closeNoteModal();
}

// ── Receipt Modal ──
/** @param {string} sessionId */
export function openReceiptModal(sessionId) {
  const sessions = getData(STORAGE_KEYS.SESSIONS, {});
  const settings = getData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  const session = sessions[sessionId];
  if (!session) return;

  const subtotal = getSessionSubtotal(session);
  const discountAmount = calcDiscount(session, subtotal);
  const grandTotal = Math.max(0, subtotal - discountAmount);

  document.getElementById('rec-store-name').innerText = settings.storeName || 'CAFE RESTO';
  document.getElementById('rec-trans-id').innerText = session.sessionId;
  document.getElementById('rec-date').innerText = formatDateTime(new Date().toISOString());
  document.getElementById('rec-table-name').innerText = formatBindingLabel(session);
  document.getElementById('rec-order-type').innerText = session.orderType === 'takeaway' ? 'TAKEAWAY' : 'DINE-IN';

  const itemsContainer = document.getElementById('rec-items-list');
  itemsContainer.innerHTML = (session.items || []).map(item => `
    <div>
      <div class="flex justify-between font-bold">
        <span>${escapeHtml(item.name)}</span>
        <span>${formatRp(item.price * item.qty)}</span>
      </div>
      <div class="flex justify-between text-[10px] text-gray-500">
        <span>${item.qty} x ${formatRp(item.price)}</span>
        ${item.note ? `<span class="italic">(${escapeHtml(item.note)})</span>` : ''}
      </div>
    </div>
  `).join('');

  document.getElementById('rec-subtotal').innerText = formatRp(subtotal);
  const discRow = document.getElementById('rec-discount-row');
  if (discountAmount > 0) {
    discRow.classList.remove('hidden');
    document.getElementById('rec-discount').innerText = '-' + formatRp(discountAmount);
  } else {
    discRow.classList.add('hidden');
  }

  document.getElementById('rec-total').innerText = formatRp(grandTotal);
  document.getElementById('rec-pay-method').innerText = (session.paymentMethod || 'cash').toUpperCase();
  document.getElementById('rec-paid').innerText = formatRp(session.paidAmount || 0);
  document.getElementById('rec-change').innerText = formatRp((session.paidAmount || 0) - grandTotal);
  document.getElementById('rec-footer-msg').innerText = settings.receiptFooter || 'Terima kasih!';

  document.getElementById('receipt-modal').classList.remove('hidden');
}

/** @returns {void} */
export function closeReceiptModal() {
  document.getElementById('receipt-modal').classList.add('hidden');
  if (document.activeElement) document.activeElement.blur();
}

// ── Kitchen Ticket Modal ──
/** @param {import('../../constants.js').SessionData} session */
export function openKitchenModal(session) {
  if (!session) return;

  document.getElementById('kitch-date').innerText = formatDateTime(new Date().toISOString());
  document.getElementById('kitch-table-name').innerText = formatBindingLabel(session);
  document.getElementById('kitch-order-type').innerText = session.orderType === 'takeaway' ? '🥡 BUNGKUS' : '🍽️ DINE-IN';

  const container = document.getElementById('kitch-items-list');
  container.innerHTML = (session.items || []).map(item => `
    <div class="border-b border-amber-200/60 pb-2">
      <div class="flex justify-between items-center">
        <span class="font-extrabold text-sm">${escapeHtml(item.name)}</span>
        <span class="font-black text-base bg-amber-300/80 px-2 py-0.5 rounded">${item.qty}x</span>
      </div>
      ${item.note ? `<div class="mt-1 text-[11px] font-bold text-red-700 bg-red-100/80 px-2 py-0.5 rounded inline-block">📌 CATATAN: ${escapeHtml(item.note)}</div>` : ''}
    </div>
  `).join('');

  document.getElementById('kitchen-modal').classList.remove('hidden');
}

/** @returns {void} */
export function closeKitchenModal() {
  document.getElementById('kitchen-modal').classList.add('hidden');
  if (document.activeElement) document.activeElement.blur();
}

// ── Confirm Modal (Promise-based, replaces confirm()) ──
let confirmResolve = null;

/** @param {string} title @param {string} message @returns {Promise<boolean>} */
export function showConfirmModal(title, message) {
  return new Promise((resolve) => {
    confirmResolve = resolve;
    document.getElementById('confirm-title').innerText = title;
    document.getElementById('confirm-message').innerText = message;
    document.getElementById('confirm-modal').classList.remove('hidden');
  });
}

window.confirmOk = function () {
  document.getElementById('confirm-modal').classList.add('hidden');
  if (document.activeElement) document.activeElement.blur();
  if (confirmResolve) { confirmResolve(true); confirmResolve = null; }
};

window.confirmCancel = function () {
  document.getElementById('confirm-modal').classList.add('hidden');
  if (document.activeElement) document.activeElement.blur();
  if (confirmResolve) { confirmResolve(false); confirmResolve = null; }
};

// ── Prompt Modal (Promise-based, replaces prompt()) ──
let promptResolve = null;

/** @param {string} title @param {string} label @param {string} [defaultValue] @returns {Promise<string|null>} */
export function showPromptModal(title, label, defaultValue = '') {
  return new Promise((resolve) => {
    promptResolve = resolve;
    document.getElementById('prompt-title').innerText = title;
    document.getElementById('prompt-label').innerText = label;
    document.getElementById('prompt-input').value = defaultValue;
    document.getElementById('prompt-modal').classList.remove('hidden');
    document.getElementById('prompt-input').focus();
  });
}

window.promptOk = function () {
  const val = document.getElementById('prompt-input').value;
  document.getElementById('prompt-modal').classList.add('hidden');
  if (document.activeElement) document.activeElement.blur();
  if (promptResolve) { promptResolve(val); promptResolve = null; }
};

window.promptCancel = function () {
  document.getElementById('prompt-modal').classList.add('hidden');
  if (document.activeElement) document.activeElement.blur();
  if (promptResolve) { promptResolve(null); promptResolve = null; }
};
