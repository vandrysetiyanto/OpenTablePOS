import { getState } from '../store.js';
import { getData } from '../storage.js';
import { STORAGE_KEYS } from '../constants.js';
import { escapeHtml, formatRp, getElapsedMinutes, formatDuration } from '../format.js';

/** @param {HTMLElement} container */
export function renderTablesGridView(container) {
  const tables = getData(STORAGE_KEYS.TABLES, []);
  const sessions = getData(STORAGE_KEYS.SESSIONS, {});
  const { isOwner } = getState();

  const activeSessionsByTable = {};
  Object.values(sessions).forEach(s => {
    if (s.bindType === 'table' && s.status === 'active') {
      if (!activeSessionsByTable[s.bindId]) activeSessionsByTable[s.bindId] = [];
      activeSessionsByTable[s.bindId].push(s);
    }
  });

  let html = `
    <div class="mb-4 flex items-center justify-between">
      <div>
        <h2 class="font-bold text-lg text-gray-900 dark:text-white">Status Meja</h2>
        <p class="text-xs text-gray-500 dark:text-gray-400">Pilih meja untuk membuat pesanan</p>
      </div>
      <div class="flex space-x-2">
        <button onclick="window.startTakeaway()" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1 shadow-sm active:scale-95">
          <span>🥡</span> <span>Bungkus</span>
        </button>
        ${isOwner ? `<button onclick="window.promptAddTable()" class="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1 shadow-sm"><span>+</span> <span>Meja</span></button>` : ''}
      </div>
    </div>
    <div class="grid grid-cols-2 gap-3">
  `;

  tables.forEach(table => {
    const tableSessions = activeSessionsByTable[table.id] || [];
    const isOccupied = tableSessions.length > 0;
    const groupCount = tableSessions.length;

    let totalAmount = 0;
    let elapsedText = '';
    if (isOccupied) {
      totalAmount = tableSessions.reduce((sum, s) =>
        sum + (s.items || []).reduce((sub, item) => sub + (item.price * item.qty), 0), 0);
      const firstStart = tableSessions[0].startTime;
      elapsedText = formatDuration(getElapsedMinutes(firstStart));
    }

    html += `
      <div onclick="window.openTableDetail('${table.id}')" class="relative rounded-2xl p-4 transition-all duration-200 cursor-pointer active:scale-95 border ${
        isOccupied
          ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 shadow-sm'
          : 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 hover:border-emerald-400'
      }">
        <div class="flex items-start justify-between mb-2">
          <span class="font-bold text-base tracking-tight truncate">${escapeHtml(table.name)}</span>
          <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
            isOccupied ? 'bg-amber-200 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300' : 'bg-emerald-200 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300'
          }">${isOccupied ? `${groupCount} GRUP` : 'KOSONG'}</span>
        </div>
        ${isOccupied ? `
          <div class="mt-2">
            <div class="flex justify-between items-center text-[10px] opacity-75 font-semibold mb-0.5">
              <span>${groupCount} grup aktif</span>
              <span>⏱️ ${elapsedText}</span>
            </div>
            <p class="font-extrabold text-lg text-amber-700 dark:text-amber-400">${formatRp(totalAmount)}</p>
          </div>
        ` : `
          <div class="mt-4 pt-2 border-t border-emerald-200/50 dark:border-emerald-800/50 flex items-center justify-between text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <span>Siap digunakan</span>
            <span>➔</span>
          </div>
        `}
      </div>
    `;
  });

  html += `</div>`;
  container.innerHTML = html;
}
