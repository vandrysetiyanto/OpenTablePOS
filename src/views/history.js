import { getState, setState } from '../store.js';
import { escapeHtml, formatRp, formatDateTime, formatDateShort } from '../format.js';
import { getHistory } from '../services/data.js';
import { exportHistoryCSV } from '../utils/csv.js';
import { showToast } from '../components/toast.js';

/** @param {HTMLElement} container */
export function renderHistoryView(container) {
  const history = getHistory();
  const { historyFilterPeriod } = getState();
  const now = new Date();

  const filteredHistory = history.filter(h => {
    const end = new Date(h.endTime);
    if (historyFilterPeriod === 'today') return end.toDateString() === now.toDateString();
    if (historyFilterPeriod === '7days') return (now - end) / (1000 * 3600 * 24) <= 7;
    return true;
  });

  const totalRevenue = filteredHistory.reduce((sum, h) => sum + h.grandTotal, 0);

  // ── P&L Calculations ──
  const totalCOGS = filteredHistory.reduce((sum, h) =>
    sum + (h.items || []).reduce((s, item) => s + (item.qty * (item.costPrice || 0)), 0), 0);
  const grossProfit = totalRevenue - totalCOGS;
  const marginPercent = totalRevenue > 0 ? ((grossProfit / totalRevenue) * 100) : 0;

  // Top items stat
  const itemStats = {};
  filteredHistory.forEach(h => (h.items || []).forEach(item => {
    if (!itemStats[item.name]) itemStats[item.name] = { qty: 0, revenue: 0 };
    itemStats[item.name].qty += item.qty;
    itemStats[item.name].revenue += (item.price * item.qty);
  }));
  const topItems = Object.entries(itemStats).map(([n, d]) => ({ name: n, ...d })).sort((a, b) => b.qty - a.qty).slice(0, 5);

  let html = `
    <div class="bg-gradient-to-r from-indigo-600 to-indigo-800 text-white p-5 rounded-3xl shadow-lg mb-4">
      <div class="flex justify-between items-start">
        <div>
          <p class="text-xs opacity-80 font-medium">Omset Terfilter</p>
          <h2 class="text-2xl font-black mt-1">${formatRp(totalRevenue)}</h2>
        </div>
        <div class="text-right">
          <span class="text-xs bg-white/20 px-2.5 py-1 rounded-full font-bold block mb-1">${filteredHistory.length} Transaksi</span>
          <button onclick="window.exportHistoryCSV()" class="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-600 text-white text-[10px] font-bold rounded-full">📊 Ekspor CSV</button>
        </div>
      </div>
      <div class="mt-4 pt-3 border-t border-white/20 flex space-x-2">
        <button onclick="window.setHistoryFilter('today')" class="px-3 py-1 rounded-xl text-xs font-bold transition-all ${historyFilterPeriod === 'today' ? 'bg-white text-indigo-800 shadow' : 'bg-white/10 text-white'}">Hari Ini</button>
        <button onclick="window.setHistoryFilter('7days')" class="px-3 py-1 rounded-xl text-xs font-bold transition-all ${historyFilterPeriod === '7days' ? 'bg-white text-indigo-800 shadow' : 'bg-white/10 text-white'}">7 Hari</button>
        <button onclick="window.setHistoryFilter('all')" class="px-3 py-1 rounded-xl text-xs font-bold transition-all ${historyFilterPeriod === 'all' ? 'bg-white text-indigo-800 shadow' : 'bg-white/10 text-white'}">Semua</button>
      </div>
    </div>

    ${filteredHistory.length > 0 ? `
      <div class="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm mb-4">
        <h3 class="font-bold text-xs text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-3">📊 Laba Rugi</h3>
        <div class="grid grid-cols-3 gap-3">
          <div class="text-center p-2.5 bg-indigo-50 dark:bg-gray-700/50 rounded-2xl">
            <p class="text-[9px] text-gray-500 dark:text-gray-400 font-medium uppercase">Omset</p>
            <p class="font-black text-sm text-indigo-600 dark:text-indigo-400 mt-1">${formatRp(totalRevenue)}</p>
          </div>
          <div class="text-center p-2.5 bg-amber-50 dark:bg-gray-700/50 rounded-2xl">
            <p class="text-[9px] text-gray-500 dark:text-gray-400 font-medium uppercase">Modal</p>
            <p class="font-black text-sm text-amber-600 dark:text-amber-400 mt-1">${formatRp(totalCOGS)}</p>
          </div>
          <div class="text-center p-2.5 bg-emerald-50 dark:bg-gray-700/50 rounded-2xl">
            <p class="text-[9px] text-gray-500 dark:text-gray-400 font-medium uppercase">Laba Kotor</p>
            <p class="font-black text-sm text-emerald-600 dark:text-emerald-400 mt-1">${formatRp(grossProfit)}</p>
          </div>
        </div>
        <div class="mt-2 pt-2 border-t border-gray-100 dark:border-gray-700 flex justify-between text-[10px] text-gray-500">
          <span>Margin Laba</span>
          <span class="font-bold ${marginPercent >= 50 ? 'text-emerald-600' : marginPercent >= 30 ? 'text-amber-600' : 'text-red-500'}">${marginPercent.toFixed(1)}%</span>
        </div>
      </div>
    ` : ''}

    ${topItems.length > 0 ? `
      <div class="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm mb-4">
        <h3 class="font-bold text-xs text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-3">🔥 Menu Terlaris (Top 5)</h3>
        <div class="space-y-2.5">
          ${topItems.map((item, idx) => `
            <div class="flex justify-between items-center text-xs">
              <div class="flex items-center space-x-2 truncate pr-2">
                <span class="w-5 h-5 rounded-full bg-indigo-50 dark:bg-gray-700 font-bold text-[10px] flex items-center justify-center text-indigo-600 dark:text-indigo-300">${idx + 1}</span>
                <span class="font-bold text-gray-800 dark:text-gray-200 truncate">${escapeHtml(item.name)}</span>
              </div>
              <div class="text-right flex-shrink-0">
                <span class="font-extrabold text-indigo-600 dark:text-indigo-400">${item.qty} pcs</span>
                <span class="text-[10px] text-gray-400 ml-1">(${formatRp(item.revenue)})</span>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : ''}

    <h3 class="font-bold text-sm text-gray-900 dark:text-white mb-3">Daftar Transaksi</h3>

    ${filteredHistory.length === 0 ? `
      <div class="bg-white dark:bg-gray-800 p-8 rounded-2xl text-center text-xs text-gray-400 border border-gray-100 dark:border-gray-700">
        Tidak ada riwayat transaksi pada periode ini.
      </div>
    ` : `
      <div class="space-y-2.5">
        ${filteredHistory.map(item => `
          <div class="bg-white dark:bg-gray-800 p-3.5 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex justify-between items-center">
            <div>
              <div class="flex items-center space-x-2">
                <span class="font-bold text-sm text-gray-900 dark:text-white">${item.bindType === 'board' ? 'Papan #' : ''}${escapeHtml(item.bindLabel || item.tableName || '-')}</span>
                <span class="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-[9px] font-extrabold rounded uppercase">${item.orderType === 'takeaway' ? '🥡' : '🍽️'} ${item.paymentMethod || 'cash'}</span>
              </div>
              <p class="text-[10px] text-gray-400 mt-0.5">${formatDateTime(item.endTime)} • ${item.items.length} Item</p>
            </div>
            <div class="text-right">
              <p class="font-extrabold text-sm text-emerald-600 dark:text-emerald-400">${formatRp(item.grandTotal)}</p>
            </div>
          </div>
        `).join('')}
      </div>
    `}
  `;

  container.innerHTML = html;
}

/** @param {string} period */
export function setHistoryFilter(period) {
  setState({ historyFilterPeriod: period });
}

/** @returns {void} */
export function handleExportCSV() {
  const history = getHistory();
  if (history.length === 0) return showToast('Tidak ada data untuk diekspor', '⚠️');
  exportHistoryCSV(history) && showToast('Laporan CSV berhasil diunduh', '📊');
}
