import { getState, setState } from '../store.js';
import { getData, setData } from '../storage.js';
import { STORAGE_KEYS, DEFAULT_SETTINGS } from '../constants.js';
import { escapeHtml, formatRp } from '../format.js';
import { getActiveSession, updateSession, getSessionSubtotal, calcDiscount } from '../services/session.js';
import { openReceiptModal } from '../components/modals.js';
import { renderEqualSplitHTML, renderCustomSplitHTML } from '../components/split.js';
import { showToast } from '../components/toast.js';

/** @param {HTMLElement} container @param {string} sessionId */
export function renderBillingView(container, sessionId) {
  const session = getActiveSession(sessionId);
  if (!session) return;

  const settings = getData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  const subtotal = getSessionSubtotal(session);
  const discountAmount = calcDiscount(session, subtotal);
  const grandTotal = Math.max(0, subtotal - discountAmount);
  const paidAmount = session.paidAmount || 0;
  const changeAmount = paidAmount - grandTotal;
  const label = session.bindLabel || 'Order';

  let html = `
    <div class="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm mb-4">
      <div class="flex justify-between items-center mb-3">
        <button onclick="window.openSessionDetail('${sessionId}')" class="text-xs font-semibold text-gray-500 hover:text-gray-800 flex items-center space-x-1"><span>◀</span> <span>Kembali</span></button>
        <span class="font-bold text-sm text-gray-900 dark:text-white">Tagihan ${escapeHtml(label)}</span>
      </div>

      <div class="border-t border-b border-gray-100 dark:border-gray-700 py-3 space-y-1.5 max-h-40 overflow-y-auto mb-3">
        ${session.items.map(i => `
          <div class="flex justify-between text-xs">
            <span class="text-gray-700 dark:text-gray-300">${i.qty}x ${escapeHtml(i.name)}</span>
            <span class="font-semibold text-gray-900 dark:text-white">${formatRp(i.price * i.qty)}</span>
          </div>
        `).join('')}
      </div>

      <div class="bg-gray-50 dark:bg-gray-700/50 p-3 rounded-2xl mb-3 space-y-2">
        <div class="flex justify-between items-center text-xs font-bold text-gray-700 dark:text-gray-300">
          <span>Diskon</span>
          <span class="text-[10px] text-gray-400">Max ${settings.maxDiscountPercent}%</span>
        </div>
        <div class="flex space-x-2">
          <select id="discount-type-select" onchange="window.updateDiscountSetting('${sessionId}')" class="bg-white dark:bg-gray-800 text-xs font-bold rounded-xl border border-gray-200 dark:border-gray-600 px-2 py-2">
            <option value="percent" ${session.discountType === 'percent' ? 'selected' : ''}>% Persen</option>
            <option value="nominal" ${session.discountType === 'nominal' ? 'selected' : ''}>Rp Nominal</option>
          </select>
          <input type="number" id="discount-value-input" oninput="window.updateDiscountSetting('${sessionId}')" value="${session.discountValue || ''}" placeholder="0" class="w-full bg-white dark:bg-gray-800 text-xs font-bold rounded-xl border border-gray-200 dark:border-gray-600 px-3 py-2 text-right">
        </div>
        <p id="discount-warning-msg" class="text-[10px] font-bold text-red-500 hidden"></p>
      </div>

      <div class="space-y-1 text-xs">
        <div class="flex justify-between text-gray-500"><span>Subtotal</span><span>${formatRp(subtotal)}</span></div>
        ${discountAmount > 0 ? `<div class="flex justify-between text-red-600 font-semibold"><span>Diskon</span><span>-${formatRp(discountAmount)}</span></div>` : ''}
        <div class="flex justify-between text-base font-black text-gray-900 dark:text-white pt-2 border-t border-gray-200 dark:border-gray-700">
          <span>TOTAL AKHIR</span>
          <span class="text-indigo-600 dark:text-indigo-400 text-xl">${formatRp(grandTotal)}</span>
        </div>
      </div>
    </div>

    <div class="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm mb-4 space-y-3">
      <label class="block text-xs font-bold text-gray-700 dark:text-gray-300">Metode Pembayaran</label>
      <div class="grid grid-cols-3 gap-2">
        <button onclick="window.setPaymentMethod('${sessionId}', 'cash')" class="py-2.5 rounded-xl border text-xs font-bold ${session.paymentMethod === 'cash' || !session.paymentMethod ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300'}">💵 Tunai</button>
        <button onclick="window.setPaymentMethod('${sessionId}', 'qris')" class="py-2.5 rounded-xl border text-xs font-bold ${session.paymentMethod === 'qris' ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300'}">📱 QRIS</button>
        <button onclick="window.setPaymentMethod('${sessionId}', 'transfer')" class="py-2.5 rounded-xl border text-xs font-bold ${session.paymentMethod === 'transfer' ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300'}">🏦 Transfer</button>
      </div>

      ${session.paymentMethod === 'qris' || session.paymentMethod === 'transfer' ? `
        <div class="p-3 bg-indigo-50 dark:bg-indigo-950/40 rounded-2xl text-xs text-indigo-700 dark:text-indigo-300 font-medium text-center">
          Pastikan dana <span class="font-bold">${formatRp(grandTotal)}</span> telah masuk.
        </div>
      ` : `
        <div>
          <label class="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Uang Diterima (Rp)</label>
          <input type="number" id="paid-amount-input" oninput="window.updatePaidAmount('${sessionId}')" value="${session.paidAmount || ''}" placeholder="0" class="w-full py-3 px-4 text-xl font-black bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white rounded-2xl border border-gray-200 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500">
        </div>
        <div class="grid grid-cols-4 gap-1.5">
          <button onclick="window.setQuickCash('${sessionId}', ${grandTotal})" class="py-2 rounded-xl bg-gray-100 dark:bg-gray-700 text-[11px] font-bold text-indigo-600 dark:text-indigo-400">Pas</button>
          <button onclick="window.setQuickCash('${sessionId}', 50000)" class="py-2 rounded-xl bg-gray-100 dark:bg-gray-700 text-[11px] font-bold">50k</button>
          <button onclick="window.setQuickCash('${sessionId}', 100000)" class="py-2 rounded-xl bg-gray-100 dark:bg-gray-700 text-[11px] font-bold">100k</button>
          <button onclick="window.setQuickCash('${sessionId}', 200000)" class="py-2 rounded-xl bg-gray-100 dark:bg-gray-700 text-[11px] font-bold">200k</button>
        </div>
        <div class="p-3 rounded-2xl ${changeAmount < 0 ? 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300' : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'} flex justify-between items-center font-bold">
          <span class="text-xs">${changeAmount < 0 ? 'Kekurangan:' : 'Kembalian:'}</span>
          <span class="text-base">${formatRp(Math.abs(changeAmount))}</span>
        </div>
      `}
    </div>

    <div class="space-y-2">
      <div class="grid grid-cols-2 gap-2">
        <button onclick="window.openSplitBillView('${sessionId}')" class="py-3.5 rounded-2xl border-2 border-indigo-600 text-indigo-600 dark:text-indigo-400 font-bold text-xs flex items-center justify-center space-x-1 active:scale-95"><span>✂️</span> <span>SPLIT BILL</span></button>
        <button onclick="window.openReceiptModal('${sessionId}')" class="py-3.5 rounded-2xl border border-gray-300 dark:border-gray-600 font-bold text-xs text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center justify-center space-x-1 active:scale-95"><span>🧾</span> <span>STRUK</span></button>
      </div>
      <button onclick="window.completeCheckout('${sessionId}')" ${(session.paymentMethod === 'cash' || !session.paymentMethod) && paidAmount < grandTotal ? 'disabled' : ''} class="w-full py-4 rounded-2xl bg-emerald-600 disabled:opacity-40 text-white font-bold text-base shadow-lg shadow-emerald-600/30 transition-all active:scale-95 flex items-center justify-center space-x-2">
        <span>✅</span><span>SELESAI & TUTUP</span>
      </button>
    </div>
  `;

  container.innerHTML = html;
}

/** @param {HTMLElement} container @param {string} sessionId */
export function renderSplitBillView(container, sessionId) {
  const session = getActiveSession(sessionId);
  if (!session) return;

  const { splitBillMode } = getState();
  const subtotal = getSessionSubtotal(session);
  const discountAmount = calcDiscount(session, subtotal);
  const totalAfterDiscount = Math.max(0, subtotal - discountAmount);
  const label = session.bindLabel || 'Order';

  let html = `
    <div class="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm mb-4">
      <div class="flex justify-between items-center mb-3">
        <button onclick="window.openPayment('${sessionId}')" class="text-xs font-semibold text-gray-500 hover:text-gray-800">◀ Kembali ke Tagihan</button>
        <span class="font-bold text-sm text-gray-900 dark:text-white">Split Bill ${escapeHtml(label)}</span>
      </div>

      <div class="space-y-3 mb-4">
        <div class="flex justify-between items-center">
          <label class="text-xs font-bold text-gray-700 dark:text-gray-300">Jumlah Orang</label>
          <div class="flex items-center space-x-2">
            <button onclick="window.changeSplitPeopleCount(${getState().splitPeopleCount - 1})" class="w-8 h-8 rounded-xl bg-gray-100 dark:bg-gray-700 font-bold text-sm">−</button>
            <span class="font-bold text-base w-6 text-center">${getState().splitPeopleCount}</span>
            <button onclick="window.changeSplitPeopleCount(${getState().splitPeopleCount + 1})" class="w-8 h-8 rounded-xl bg-gray-100 dark:bg-gray-700 font-bold text-sm">+</button>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2 bg-gray-100 dark:bg-gray-700 p-1 rounded-2xl">
          <button onclick="window.setSplitMode('equal')" class="py-2 rounded-xl text-xs font-bold ${splitBillMode === 'equal' ? 'bg-white dark:bg-gray-800 text-indigo-600 shadow-sm' : 'text-gray-500'}">MODE RATA</button>
          <button onclick="window.setSplitMode('custom')" class="py-2 rounded-xl text-xs font-bold ${splitBillMode === 'custom' ? 'bg-white dark:bg-gray-800 text-indigo-600 shadow-sm' : 'text-gray-500'}">MODE CUSTOM</button>
        </div>
      </div>

      ${splitBillMode === 'equal' ? renderEqualSplitHTML(session, totalAfterDiscount) : renderCustomSplitHTML(session)}
    </div>
  `;

  container.innerHTML = html;
}
