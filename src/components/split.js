import { getState, setState } from '../store.js';
import { getData, setData } from '../storage.js';
import { formatRp } from '../format.js';
import { getSessionSubtotal, calcDiscount } from '../services/session.js';

const SPLIT_PREFIX = 'tom_split_';

function getSplitKey(sessionId) {
  return SPLIT_PREFIX + sessionId;
}

/** @param {string} sessionId */
export function loadSplitState(sessionId) {
  const saved = getData(getSplitKey(sessionId));
  if (saved) {
    setState({
      splitAssignments: saved.splitAssignments || {},
      splitPaidStatus: saved.splitPaidStatus || {},
      splitBillMode: saved.splitBillMode || 'equal',
      splitPeopleCount: saved.splitPeopleCount || 2,
    });
  }
}

function saveCurrentSplitState() {
  const { currentSessionId, splitAssignments, splitPaidStatus, splitBillMode, splitPeopleCount } = getState();
  if (!currentSessionId) return;
  setData(getSplitKey(currentSessionId), { splitAssignments, splitPaidStatus, splitBillMode, splitPeopleCount });
}

/** @param {import('../../constants.js').SessionData} session @param {number} grandTotal @returns {string} */
export function renderEqualSplitHTML(session, grandTotal) {
  const { splitPeopleCount, splitPaidStatus } = getState();
  const perPerson = Math.ceil(grandTotal / splitPeopleCount);

  return `
    <div class="space-y-2">
      <p class="text-xs text-gray-500 font-semibold mb-2">Total ${formatRp(grandTotal)} dibagi ${splitPeopleCount} orang sama rata:</p>
      ${Array.from({ length: splitPeopleCount }).map((_, idx) => {
        const isPaid = !!splitPaidStatus[idx];
        return `
          <div class="p-3.5 rounded-2xl border ${isPaid ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300' : 'bg-gray-50 dark:bg-gray-700/50 border-gray-200 dark:border-gray-600'} flex justify-between items-center">
            <div>
              <h5 class="font-bold text-sm text-gray-900 dark:text-white">Orang ${idx + 1}</h5>
              <p class="font-black text-sm text-indigo-600 dark:text-indigo-400">${formatRp(perPerson)}</p>
            </div>
            <button onclick="window.toggleSplitPaid(${idx})" class="px-3 py-1.5 rounded-xl text-xs font-bold ${isPaid ? 'bg-emerald-600 text-white' : 'bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-200'}">
              ${isPaid ? '✓ LUNAS' : 'Tandai Lunas'}
            </button>
          </div>
        `;
      }).join('')}
      ${checkAllSplitPaid() ? `
        <button onclick="window.completeSplitCheckout()" class="w-full mt-4 py-4 rounded-2xl bg-emerald-600 text-white font-bold text-base shadow-lg shadow-emerald-600/30">
          SEMUA LUNAS - TUTUP MEJA
        </button>
      ` : ''}
    </div>
  `;
}

/** @param {import('../../constants.js').SessionData} session @returns {string} */
export function renderCustomSplitHTML(session) {
  const { splitPeopleCount, splitAssignments, splitPaidStatus } = getState();
  const subtotal = getSessionSubtotal(session);
  const discountAmount = calcDiscount(session, subtotal);

  session.items.forEach((_, idx) => {
    if (splitAssignments[idx] === undefined) splitAssignments[idx] = 0;
  });

  const personSubtotals = Array(splitPeopleCount).fill(0);
  session.items.forEach((item, idx) => {
    const assignedPerson = splitAssignments[idx] || 0;
    personSubtotals[assignedPerson] += (item.price * item.qty);
  });

  const discountRatio = subtotal > 0 ? (subtotal - discountAmount) / subtotal : 1;

  return `
    <div class="space-y-4">
      <p class="text-xs text-gray-500 font-semibold">Pilih siapa yang memesan masing-masing item:</p>
      <div class="space-y-2 border-b border-gray-200 dark:border-gray-700 pb-4">
        ${session.items.map((item, idx) => `
          <div class="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-2xl flex items-center justify-between">
            <div class="max-w-[50%]">
              <p class="font-bold text-xs text-gray-900 dark:text-white truncate">${item.qty}x ${item.name}</p>
              <p class="text-[10px] text-gray-500">${formatRp(item.price * item.qty)}</p>
            </div>
            <select onchange="window.assignCustomSplitItem(${idx}, this.value)" class="bg-white dark:bg-gray-800 text-xs font-bold rounded-xl border border-gray-300 dark:border-gray-600 p-2">
              ${Array.from({ length: splitPeopleCount }).map((_, pIdx) => `
                <option value="${pIdx}" ${splitAssignments[idx] == pIdx ? 'selected' : ''}>Orang ${pIdx + 1}</option>
              `).join('')}
            </select>
          </div>
        `).join('')}
      </div>
      <div class="space-y-2">
        ${Array.from({ length: splitPeopleCount }).map((_, pIdx) => {
          const pTotal = Math.round(personSubtotals[pIdx] * discountRatio);
          const isPaid = !!splitPaidStatus[pIdx];
          return `
            <div class="p-3.5 rounded-2xl border ${isPaid ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700'} flex justify-between items-center shadow-sm">
              <div>
                <h5 class="font-bold text-xs text-gray-900 dark:text-white">Orang ${pIdx + 1}</h5>
                <p class="font-black text-sm text-indigo-600 dark:text-indigo-400">${formatRp(pTotal)}</p>
              </div>
              <button onclick="window.toggleSplitPaid(${pIdx})" class="px-3 py-1.5 rounded-xl text-xs font-bold ${isPaid ? 'bg-emerald-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200'}">
                ${isPaid ? '✓ LUNAS' : 'Tandai Lunas'}
              </button>
            </div>
          `;
        }).join('')}
      </div>
      ${checkAllSplitPaid() ? `
        <button onclick="window.completeSplitCheckout()" class="w-full mt-4 py-4 rounded-2xl bg-emerald-600 text-white font-bold text-base shadow-lg shadow-emerald-600/30">
          SEMUA LUNAS - TUTUP MEJA
        </button>
      ` : ''}
    </div>
  `;
}

function checkAllSplitPaid() {
  const { splitPeopleCount, splitPaidStatus } = getState();
  for (let i = 0; i < splitPeopleCount; i++) {
    if (!splitPaidStatus[i]) return false;
  }
  return true;
}

/** @param {number} cnt */
export function changeSplitPeopleCount(cnt) {
  if (cnt >= 2 && cnt <= 10) {
    setState({ splitPeopleCount: cnt });
    saveCurrentSplitState();
  }
}

/** @param {string} mode */
export function setSplitMode(mode) {
  setState({ splitBillMode: mode });
  saveCurrentSplitState();
}

/** @param {number} itemIdx @param {number|string} personIdx */
export function assignCustomSplitItem(itemIdx, personIdx) {
  const { splitAssignments } = getState();
  splitAssignments[itemIdx] = parseInt(personIdx);
  saveCurrentSplitState();
}

/** @param {number} personIdx */
export function toggleSplitPaid(personIdx) {
  const { splitPaidStatus } = getState();
  splitPaidStatus[personIdx] = !splitPaidStatus[personIdx];
  saveCurrentSplitState();
}

/** @returns {void} */
export function resetSplitState() {
  const { currentSessionId } = getState();
  setState({ splitPaidStatus: {}, splitAssignments: {}, splitBillMode: 'equal', splitPeopleCount: 2 });
  if (currentSessionId) {
    setData(getSplitKey(currentSessionId), null);
  }
}
