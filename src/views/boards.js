import { getData } from '../storage.js';
import { STORAGE_KEYS } from '../constants.js';
import { formatRp } from '../format.js';
import { getAllActiveSessions, createSession } from '../services/session.js';
import { showToast } from '../components/toast.js';

/** @param {HTMLElement} container */
export function renderBoardsGridView(container) {
  const boards = getData(STORAGE_KEYS.BOARDS, []);
  const sessions = getAllActiveSessions();

  const activeByBoard = {};
  sessions.forEach(s => {
    if (s.bindType === 'board') activeByBoard[s.bindId] = s;
  });

  let html = `
    <div class="mb-4 flex items-center justify-between">
      <div>
        <h2 class="font-bold text-lg text-gray-900 dark:text-white">Papan Nomor</h2>
        <p class="text-xs text-gray-500 dark:text-gray-400">Ketik nomor, pilih papan, atau ambil baru</p>
      </div>
      <div class="flex space-x-2">
        <button onclick="window.startTakeaway()" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1 shadow-sm active:scale-95">
          <span>🥡</span> <span>Bungkus</span>
        </button>
        <button onclick="window.autoAssignBoard()" class="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1 shadow-sm">
          <span>🎲</span> <span>Ambil Baru</span>
        </button>
      </div>
    </div>

    <div class="relative mb-3">
      <input type="text" id="board-search-input" oninput="window.filterBoardGrid()" onkeydown="if(event.key==='Enter')window.goToBoardSearch()" placeholder="🔍 Cari nomor papan (misal: 07)..." class="w-full py-2.5 pl-4 pr-10 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-2xl border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm">
    </div>

    <div id="board-grid-container" class="grid grid-cols-3 gap-2.5">
  `;

  boards.forEach(board => {
    const session = activeByBoard[board.id];
    const isOccupied = !!session;

    let total = 0;
    if (isOccupied) {
      total = (session.items || []).reduce((sum, item) => sum + (item.price * item.qty), 0);
    }

    html += `
      <div data-board-id="${board.id}" data-board-label="${board.label}" class="board-card relative rounded-2xl p-3 transition-all duration-200 cursor-pointer active:scale-95 border text-center ${
        isOccupied
          ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800'
          : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-indigo-300'
      }" onclick="window.openBoardDetail('${board.id}')">
        <div class="text-2xl font-black ${isOccupied ? 'text-amber-700 dark:text-amber-400' : 'text-gray-400 dark:text-gray-500'}">#${board.label}</div>
        ${isOccupied ? `
          <div class="mt-1 text-[10px] font-bold text-amber-700 dark:text-amber-300">TERPAKAI</div>
          <div class="text-xs font-extrabold text-amber-800 dark:text-amber-200">${formatRp(total)}</div>
        ` : `
          <div class="mt-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">Tersedia</div>
        `}
      </div>
    `;
  });

  html += `</div>`;
  container.innerHTML = html;
}

/** @returns {void} */
export function autoAssignBoard() {
  const boards = getData(STORAGE_KEYS.BOARDS, []);
  const sessions = getAllActiveSessions();

  const usedBoardIds = new Set();
  sessions.forEach(s => {
    if (s.bindType === 'board') usedBoardIds.add(s.bindId);
  });

  const available = boards.find(b => !usedBoardIds.has(b.id));
  if (!available) {
    showToast('Semua papan sedang terpakai!', '⚠️');
    return;
  }

  const sessionId = createSession('board', available.id, available.label);
  showToast(`Papan #${available.label} siap digunakan`, '🎲');
  window.openSessionDetail(sessionId);
}

/** @returns {void} */
export function filterBoardGrid() {
  const query = (document.getElementById('board-search-input').value || '').trim().toLowerCase();
  document.querySelectorAll('.board-card').forEach(card => {
    const label = card.getAttribute('data-board-label');
    const match = !query || label.includes(query);
    card.style.display = match ? '' : 'none';
  });
}

/** @returns {void} */
export function goToBoardSearch() {
  const query = (document.getElementById('board-search-input').value || '').trim();
  if (!query) return;

  const boards = getData(STORAGE_KEYS.BOARDS, []);
  const match = boards.find(b => b.label === query || b.id === `b${query}`);
  if (match) {
    window.openBoardDetail(match.id);
  } else {
    showToast(`Papan #${query} tidak ditemukan`, '⚠️');
  }
}
