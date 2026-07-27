import { getState } from '../store.js';
import { escapeHtml, formatRp } from '../format.js';
import { getMenu, addMenuItem, deleteMenuItem } from '../services/data.js';
import { logAudit } from '../services/audit.js';
import { showToast } from '../components/toast.js';
import { showConfirmModal, showPromptModal } from '../components/modals.js';

/** @param {HTMLElement} container */
export function renderMenuView(container) {
  const menuList = getMenu();
  const { isOwner } = getState();

  let html = `
    <div class="mb-4 flex justify-between items-center">
      <div>
        <h2 class="font-bold text-lg text-gray-900 dark:text-white">Daftar Menu</h2>
        <p class="text-xs text-gray-500">Kelola item makanan dan minuman</p>
      </div>
      ${isOwner ? `<button onclick="window.promptAddMenuItem()" class="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm">+ Tambah Menu</button>` : ''}
    </div>
    <div class="space-y-2">
      ${menuList.map(item => `
        <div class="bg-white dark:bg-gray-800 p-3.5 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex justify-between items-center">
          <div>
            <h4 class="font-bold text-sm text-gray-900 dark:text-white">${escapeHtml(item.name)}</h4>
            <span class="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-[10px] font-semibold rounded-full">${escapeHtml(item.category)}</span>
          </div>
          <div class="flex items-center space-x-3">
            <div class="text-right">
              <span class="font-extrabold text-sm text-indigo-600 dark:text-indigo-400">${formatRp(item.price)}</span>
              ${isOwner ? `<p class="text-[9px] text-gray-400 mt-0.5">Modal ${formatRp(item.costPrice || 0)}</p>` : ''}
            </div>
            ${isOwner ? `<button onclick="window.deleteMenuItem('${item.id}')" class="text-xs text-red-500 hover:text-red-700 p-1">🗑️</button>` : ''}
          </div>
        </div>
      `).join('')}
    </div>
  `;

  container.innerHTML = html;
}

/** @returns {Promise<void>} */
export async function handlePromptAddMenuItem() {
  const name = await showPromptModal('Tambah Menu', 'Nama Menu Baru:');
  if (!name || !name.trim()) return;

  const priceStr = await showPromptModal('Tambah Menu', 'Harga Jual (Rp):');
  const price = parseFloat(priceStr);
  if (isNaN(price) || price < 0) return showToast('Harga tidak valid', '⚠️');

  const costStr = await showPromptModal('Tambah Menu', 'Harga Modal (Rp):');
  const costPrice = parseFloat(costStr) || 0;
  if (costPrice < 0) return showToast('Modal tidak valid', '⚠️');

  const cat = await showPromptModal('Tambah Menu', 'Kategori (Makanan/Minuman/Lainnya):');
  if (!cat || !cat.trim()) return;

  addMenuItem(name.trim(), price, cat.trim(), costPrice);
  logAudit('menu_add', `Menu baru: ${name.trim()} (${cat.trim()} — ${price}, modal ${costPrice})`);
  showToast('Menu berhasil ditambahkan', '✅');
}

/** @param {string} menuId @returns {Promise<void>} */
export async function handleDeleteMenuItem(menuId) {
  const confirmed = await showConfirmModal('Hapus Menu', 'Hapus menu ini?');
  if (!confirmed) return;
  logAudit('menu_delete', `Menu dihapus (ID: ${menuId})`);
  deleteMenuItem(menuId);
  showToast('Menu dihapus', '🗑️');
}
