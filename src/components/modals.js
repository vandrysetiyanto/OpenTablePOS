import { getState, setState } from '../store.js';
import { getData } from '../storage.js';
import { STORAGE_KEYS, DEFAULT_SETTINGS } from '../constants.js';
import { escapeHtml, formatRp, formatDateTime } from '../format.js';
import { getSessionSubtotal, calcDiscount, saveItemNote } from '../services/session.js';
import { showToast } from './toast.js';

let previousActiveElement = null;
let activeModalElement = null;

function getFocusableElements(container) {
  return container.querySelectorAll(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  );
}

const ESCAPE_CLOSE_MAP = {
  'pin-modal': 'closePinModal',
  'change-pin-modal': 'closeChangePinModal',
  'note-modal': 'closeNoteModal',
  'receipt-modal': 'closeReceiptModal',
  'kitchen-modal': 'closeKitchenModal',
  'confirm-modal': 'confirmCancel',
  'prompt-modal': 'promptCancel',
};

function trapFocus(event) {
  if (!activeModalElement) return;
  const modalId = activeModalElement.id;
  if (event.key === 'Escape') {
    const closeFn = ESCAPE_CLOSE_MAP[modalId];
    if (closeFn && typeof window[closeFn] === 'function') {
      window[closeFn]();
    }
    return;
  }
  if (event.key !== 'Tab') return;
  const focusable = getFocusableElements(activeModalElement);
  if (focusable.length === 0) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function openModal(modalId, focusId, labelledById) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  previousActiveElement = document.activeElement;
  activeModalElement = modal;
  modal.classList.remove('hidden');
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  if (labelledById) modal.setAttribute('aria-labelledby', labelledById);
  if (focusId) {
    const el = document.getElementById(focusId);
    if (el) el.focus();
  } else {
    const firstFocusable = getFocusableElements(modal)[0];
    if (firstFocusable) firstFocusable.focus();
  }
  document.addEventListener('keydown', trapFocus);
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.classList.add('hidden');
  modal.removeAttribute('role');
  modal.removeAttribute('aria-modal');
  if (activeModalElement === modal) {
    activeModalElement = null;
    document.removeEventListener('keydown', trapFocus);
  }
  if (previousActiveElement && previousActiveElement.focus) {
    previousActiveElement.focus();
    previousActiveElement = null;
  }
}

// ── PIN Modal ──
export function openPinModal() {
  document.getElementById('pin-input').value = '';
  openModal('pin-modal', 'pin-input', 'pin-modal-title');
}

export function closePinModal() {
  closeModal('pin-modal');
  if (document.activeElement) document.activeElement.blur();
}

// ── Change PIN Modal ──
export function openChangePinModal() {
  document.getElementById('new-pin-input').value = '';
  openModal('change-pin-modal', 'new-pin-input', null);
}

export function closeChangePinModal() {
  closeModal('change-pin-modal');
  if (document.activeElement) document.activeElement.blur();
}

// ── Note Modal ──
function formatBindingLabel(session) {
  const label = session.bindLabel || session.tableName || '-';
  if (session.bindType === 'board') return `PAPAN #${label}`;
  if (session.orderType === 'takeaway' || !session.bindType) return 'TAKEAWAY';
  return label.toUpperCase();
}

export function openNoteModal(sessionId, itemIndex) {
  const sessions = getData(STORAGE_KEYS.SESSIONS, {});
  const session = sessions[sessionId];
  if (!session || !session.items[itemIndex]) return;

  setState({ editingItemNoteIdx: itemIndex });
  document.getElementById('note-item-title').innerText = session.items[itemIndex].name;
  document.getElementById('note-input').value = session.items[itemIndex].note || '';
  openModal('note-modal', 'note-input', null);
}

export function closeNoteModal() {
  closeModal('note-modal');
  setState({ editingItemNoteIdx: null });
  if (document.activeElement) document.activeElement.blur();
}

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

  openModal('receipt-modal', null, null);
}

export function closeReceiptModal() {
  closeModal('receipt-modal');
  if (document.activeElement) document.activeElement.blur();
}

// ── Kitchen Ticket Modal ──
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

  openModal('kitchen-modal', null, null);
}

export function closeKitchenModal() {
  closeModal('kitchen-modal');
  if (document.activeElement) document.activeElement.blur();
}

// ── Confirm Modal ──
let confirmResolve = null;

export function showConfirmModal(title, message) {
  return new Promise((resolve) => {
    confirmResolve = resolve;
    document.getElementById('confirm-title').innerText = title;
    document.getElementById('confirm-message').innerText = message;
    openModal('confirm-modal', null, 'confirm-title');
  });
}

window.confirmOk = function () {
  closeModal('confirm-modal');
  if (document.activeElement) document.activeElement.blur();
  if (confirmResolve) { confirmResolve(true); confirmResolve = null; }
};

window.confirmCancel = function () {
  closeModal('confirm-modal');
  if (document.activeElement) document.activeElement.blur();
  if (confirmResolve) { confirmResolve(false); confirmResolve = null; }
};

// ── Prompt Modal ──
let promptResolve = null;

export function showPromptModal(title, label, defaultValue = '') {
  return new Promise((resolve) => {
    promptResolve = resolve;
    document.getElementById('prompt-title').innerText = title;
    document.getElementById('prompt-label').innerText = label;
    document.getElementById('prompt-input').value = defaultValue;
    openModal('prompt-modal', 'prompt-input', 'prompt-title');
  });
}

window.promptOk = function () {
  const val = document.getElementById('prompt-input').value;
  closeModal('prompt-modal');
  if (document.activeElement) document.activeElement.blur();
  if (promptResolve) { promptResolve(val); promptResolve = null; }
};

window.promptCancel = function () {
  closeModal('prompt-modal');
  if (document.activeElement) document.activeElement.blur();
  if (promptResolve) { promptResolve(null); promptResolve = null; }
};
