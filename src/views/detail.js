import { getState, setState } from '../store.js';
import { getData } from '../storage.js';
import { STORAGE_KEYS, CATEGORIES } from '../constants.js';
import { formatRp, getElapsedMinutes, formatDuration, formatTimeShort, escapeHtml } from '../format.js';
import { getActiveSession, addItemToSession, updateItemQty, deleteItem, getSessionSubtotal, getAllActiveSessions, createSession } from '../services/session.js';
import { getMenu } from '../services/data.js';
import { showToast } from '../components/toast.js';

/** @param {HTMLElement} container @returns {void} */
export function renderTableDetailView(container) {
  const { currentTableId } = getState();
  if (!currentTableId) return;

  const tables = getData(STORAGE_KEYS.TABLES, []);
  const table = tables.find(t => t.id === currentTableId);
  if (!table) return;

  const tableSessions = getAllActiveSessions().filter(s => s.bindType === 'table' && s.bindId === currentTableId);

  if (tableSessions.length === 0) {
    renderEmptyTable(container, table);
    return;
  }

  let html = `
    <div class="flex items-center justify-between mb-3">
      <button onclick="window.backToTables()" class="p-2 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">◀</button>
      <h2 class="font-bold text-base text-gray-900 dark:text-white">${escapeHtml(table.name)}</h2>
      <button onclick="window.createNewTableGroup('${table.id}')" class="px-3 py-1.5 bg-indigo-600 text-white rounded-xl text-xs font-bold">+ Grup</button>
    </div>
    <div class="space-y-3">
  `;

  tableSessions.forEach((session, idx) => {
    const subtotal = getSessionSubtotal(session);
    const elapsed = formatDuration(getElapsedMinutes(session.startTime));

    html += `
      <div class="bg-white dark:bg-gray-800 rounded-2xl p-4 border border-gray-100 dark:border-gray-700 shadow-sm">
        <div class="flex justify-between items-center mb-2">
          <span class="font-bold text-sm text-indigo-600 dark:text-indigo-400">Grup ${idx + 1}</span>
          <span class="text-[10px] text-gray-400">⏱️ ${elapsed}</span>
        </div>
        <div class="text-xs text-gray-500 mb-2">${session.items.length} item • ${formatRp(subtotal)}</div>
        <div class="grid grid-cols-2 gap-2">
          <button onclick="window.openSessionDetail('${session.sessionId}')" class="py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold">Pilih</button>
          <button onclick="window.openPayment('${session.sessionId}')" class="py-2 rounded-xl border border-gray-300 text-xs font-bold">Bayar</button>
        </div>
      </div>
    `;
  });

  html += `</div>`;
  container.innerHTML = html;
}

function renderEmptyTable(container, table) {
  container.innerHTML = `
    <div class="bg-white dark:bg-gray-800 rounded-3xl p-6 text-center border border-gray-100 dark:border-gray-700 shadow-sm my-8 animate-slide-in">
      <div class="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-4 text-2xl font-bold">🛋️</div>
      <h2 class="text-xl font-bold text-gray-900 dark:text-white mb-1">${escapeHtml(table.name)}</h2>
      <p class="text-xs text-gray-500 dark:text-gray-400 mb-6">Meja kosong. Buat grup baru untuk mulai pesanan.</p>
      <button onclick="window.createNewTableGroup('${table.id}')" class="w-full py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base shadow-lg shadow-emerald-600/30 transition-all active:scale-95">Buka Grup Baru</button>
      <button onclick="window.backToTables()" class="w-full mt-2 py-3 rounded-2xl border border-gray-300 dark:border-gray-600 font-semibold text-xs text-gray-600 dark:text-gray-300">Kembali</button>
    </div>
  `;
}

function buildOrderedItemsHTML(session) {
  if (session.items.length === 0) {
    return `
      <div class="flex justify-between items-center mb-2 px-1">
        <span class="text-xs font-bold text-gray-500 uppercase tracking-wider">Item Dipesan (0)</span>
      </div>
      <div class="bg-white dark:bg-gray-800 rounded-2xl py-6 text-center border border-dashed border-gray-300 dark:border-gray-700 mb-2">
        <p class="text-gray-400 text-xs">Belum ada item. Tap menu di bawah untuk menambahkan.</p>
      </div>
    `;
  }
  return `
    <div class="flex justify-between items-center mb-2 px-1">
      <span class="text-xs font-bold text-gray-500 uppercase tracking-wider">Item Dipesan (${session.items.length})</span>
    </div>
    <div class="space-y-1.5 max-h-48 overflow-y-auto pr-1" id="ordered-items-scroll">
      ${session.items.map((item, idx) => `
        <div class="bg-white dark:bg-gray-800 p-2.5 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between">
          <div class="flex-1 min-w-0 mr-2">
            <div class="flex items-center space-x-1.5">
              <span class="font-bold text-sm text-gray-900 dark:text-white truncate">${escapeHtml(item.name)}</span>
              ${item.note ? `<span class="text-[10px] text-amber-600 dark:text-amber-400 truncate" title="${escapeHtml(item.note)}">📝</span>` : ''}
            </div>
            <p class="text-[10px] text-gray-400">${formatRp(item.price)} × ${item.qty} = ${formatRp(item.price * item.qty)}</p>
          </div>
          <div class="flex items-center space-x-1 flex-shrink-0">
            <button onclick="window.openNoteModal('${session.sessionId}', ${idx})" class="w-7 h-7 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-300 text-xs flex items-center justify-center hover:bg-gray-100">✏️</button>
            <button onclick="window.updateQty('${session.sessionId}', ${idx}, -1)" class="w-7 h-7 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-white font-bold text-sm flex items-center justify-center hover:bg-gray-200 active:scale-90">−</button>
            <span class="font-bold text-xs w-4 text-center">${item.qty}</span>
            <button onclick="window.updateQty('${session.sessionId}', ${idx}, 1)" class="w-7 h-7 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-white font-bold text-sm flex items-center justify-center hover:bg-gray-200 active:scale-90">+</button>
            <button onclick="window.deleteItem('${session.sessionId}', ${idx})" class="w-7 h-7 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-500 dark:text-red-400 font-bold text-xs flex items-center justify-center hover:bg-red-100 ml-0.5">✕</button>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function buildFooterHTML(session) {
  const subtotal = getSessionSubtotal(session);
  return `
    <div class="flex justify-between items-center">
      <span class="text-xs font-semibold text-gray-500">Total Sementara</span>
      <span class="text-xl font-black text-gray-900 dark:text-white">${formatRp(subtotal)}</span>
    </div>
    <div class="grid grid-cols-5 gap-2">
      <button onclick="window.openKitchenModal('${session.sessionId}')" ${session.items.length === 0 ? 'disabled' : ''} class="col-span-2 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white font-bold text-xs shadow-md shadow-amber-500/20 active:scale-95 flex items-center justify-center space-x-1"><span>👨‍🍳</span> <span>TIKET</span></button>
      <button onclick="window.openPayment('${session.sessionId}')" ${session.items.length === 0 ? 'disabled' : ''} class="col-span-3 py-3.5 rounded-2xl bg-indigo-600 disabled:opacity-40 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 transition-all active:scale-95 flex items-center justify-center space-x-1"><span>💳</span> <span>PROSES TAGIHAN</span></button>
    </div>
  `;
}

/** @param {string} sessionId */
export function partialUpdateSessionView(sessionId) {
  const session = getActiveSession(sessionId);
  if (!session) return;

  const menuGrid = document.getElementById('menu-grid');
  const savedScrollTop = menuGrid ? menuGrid.scrollTop : 0;
  const focusedId = document.activeElement ? document.activeElement.id : null;

  const itemsSection = document.getElementById('ordered-items-section');
  if (itemsSection) {
    itemsSection.innerHTML = buildOrderedItemsHTML(session);
  }

  const footer = document.getElementById('session-footer');
  if (footer) {
    footer.innerHTML = buildFooterHTML(session);
  }

  if (menuGrid) {
    menuGrid.scrollTop = savedScrollTop;
  }

  if (focusedId) {
    const toFocus = document.getElementById(focusedId);
    if (toFocus) toFocus.focus();
  }
}

/** @param {HTMLElement} container @param {import('../../constants.js').SessionData} session */
export function renderSessionDetailView(container, session) {
  const tables = getData(STORAGE_KEYS.TABLES, []);
  const table = tables.find(t => t.id === session.bindId);
  const label = session.bindLabel || table?.name || 'Order';
  const menuList = getMenu();

  setState({ liveTimerInterval: setInterval(() => {
    const el = document.getElementById('live-duration-badge');
    if (el) el.innerText = formatDuration(getElapsedMinutes(session.startTime));
  }, 30000) });

  let html = `
    <!-- HEADER -->
    <div class="flex items-center justify-between mb-3 bg-white dark:bg-gray-800 p-3.5 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm">
      <div class="flex items-center space-x-2">
        <button onclick="window.backToDetail()" class="p-2 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">◀</button>
        <div>
          <h2 class="font-bold text-base text-gray-900 dark:text-white leading-tight">${escapeHtml(label)}</h2>
          <p class="text-[10px] text-gray-400">${session.sessionId} • ${formatTimeShort(session.startTime)}</p>
        </div>
      </div>
      <span id="live-duration-badge" class="px-2.5 py-1 bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 text-xs font-extrabold rounded-full">${formatDuration(getElapsedMinutes(session.startTime))}</span>
    </div>

    <div class="grid grid-cols-2 gap-2 bg-gray-100 dark:bg-gray-800 p-1 rounded-2xl mb-3" id="order-type-buttons">
      <button onclick="window.setSessionOrderType('${session.sessionId}', 'dine_in')" class="py-2 rounded-xl text-xs font-bold transition-all ${session.orderType !== 'takeaway' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 dark:text-gray-400'}">🍽️ Makan di Tempat</button>
      <button onclick="window.setSessionOrderType('${session.sessionId}', 'takeaway')" class="py-2 rounded-xl text-xs font-bold transition-all ${session.orderType === 'takeaway' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 dark:text-gray-400'}">🥡 Dibungkus</button>
    </div>

    <!-- ORDERED ITEMS -->
    <div class="mb-3" id="ordered-items-section">
      ${buildOrderedItemsHTML(session)}
    </div>

    <!-- MENU BROWSER — ALWAYS VISIBLE -->
    <div class="mb-3">
      <div class="relative mb-2">
        <input type="text" id="menu-search-input" oninput="window.filterMenuGridFromSearch('${session.sessionId}')" placeholder="🔍 Cari menu..." class="w-full py-2.5 pl-4 pr-10 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-2xl border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm">
      </div>
      <div class="flex space-x-1.5 mb-2 overflow-x-auto pb-1">
        ${CATEGORIES.map(cat => `
          <button onclick="window.selectCategoryFilter('${cat}')" class="px-3 py-1 rounded-full text-xs font-bold flex-shrink-0 ${getState().selectedCategoryFilter === cat ? 'bg-indigo-600 text-white shadow-sm' : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300'}">${cat}</button>
        `).join('')}
      </div>
      <div id="menu-grid" class="grid grid-cols-2 gap-1.5 max-h-52 overflow-y-auto">
        ${buildMenuGrid(session.sessionId, menuList, getState().selectedCategoryFilter, '')}
      </div>
    </div>

    <!-- TOTAL & ACTIONS -->
    <div id="session-footer" class="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-xl space-y-3 sticky bottom-0">
      ${buildFooterHTML(session)}
    </div>
  `;

  container.innerHTML = html;
}

function buildMenuGrid(sessionId, menuList, categoryFilter, query) {
  const lowerQuery = query.toLowerCase();
  const filtered = menuList.filter(m => {
    const matchCat = categoryFilter === 'Semua' || m.category === categoryFilter;
    const matchQuery = !query || m.name.toLowerCase().includes(lowerQuery) || m.category.toLowerCase().includes(lowerQuery);
    return matchCat && matchQuery;
  });

  if (filtered.length === 0) {
    return `<div class="col-span-2 py-6 text-center text-xs text-gray-400">Menu tidak ditemukan</div>`;
  }

  return filtered.map(m => `
    <button onclick="window.addMenuToSession('${sessionId}', '${m.id}')" class="flex flex-col items-start p-2.5 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-indigo-50 dark:hover:bg-gray-700 transition-all active:scale-95 text-left shadow-sm">
      <span class="font-semibold text-xs text-gray-900 dark:text-white leading-tight line-clamp-2">${escapeHtml(m.name)}</span>
      <span class="text-[10px] text-gray-400 mt-0.5">${escapeHtml(m.category)}</span>
      <div class="w-full flex justify-between items-center mt-1.5 pt-1.5 border-t border-gray-50 dark:border-gray-700/50">
        <span class="font-extrabold text-xs text-indigo-600 dark:text-indigo-400">${formatRp(m.price)}</span>
        <span class="w-6 h-6 rounded-lg bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shadow-sm">+</span>
      </div>
    </button>
  `).join('');
}

let searchDebounceTimer = null;

/** @param {string} sessionId */
export function filterMenuGrid(sessionId) {
  if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(() => {
    searchDebounceTimer = null;
    const query = document.getElementById('menu-search-input')?.value || '';
    const menuList = getMenu();
    const { selectedCategoryFilter } = getState();
    const grid = document.getElementById('menu-grid');
    if (grid) {
      grid.innerHTML = buildMenuGrid(sessionId, menuList, selectedCategoryFilter, query);
    }
  }, 150);
}
