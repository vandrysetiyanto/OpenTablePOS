import { getState } from '../store.js';
import { getData, setData } from '../storage.js';
import { STORAGE_KEYS, DEFAULT_SETTINGS } from '../constants.js';
import { escapeHtml } from '../format.js';
import { logAudit } from '../services/audit.js';
import { showToast } from '../components/toast.js';
import { exportBackup, importBackup as doImport, resetAllData } from '../services/data.js';
import { openChangePinModal, showConfirmModal } from '../components/modals.js';

/** @param {HTMLElement} container */
export function renderSettingsView(container) {
  const settings = getData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  const { isOwner } = getState();

  let html = `
    <div class="mb-4">
      <h2 class="font-bold text-lg text-gray-900 dark:text-white">Pengaturan Toko</h2>
      <p class="text-xs text-gray-500">Konfigurasi struk, diskon, mode operasi</p>
    </div>

    <div class="space-y-3">
      <div class="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm space-y-3">
        <h4 class="font-bold text-xs text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">Identitas Struk</h4>
        <div>
          <label class="block text-xs font-semibold mb-1 text-gray-700 dark:text-gray-300">Nama Usaha / Cafe</label>
          <input type="text" id="setting-store-name" value="${escapeHtml(settings.storeName || '')}" class="w-full text-xs p-3 bg-gray-50 dark:bg-gray-700 rounded-xl border border-gray-200 dark:border-gray-600">
        </div>
        <div>
          <label class="block text-xs font-semibold mb-1 text-gray-700 dark:text-gray-300">Pesan Penutup Struk</label>
          <input type="text" id="setting-footer-msg" value="${escapeHtml(settings.receiptFooter || '')}" class="w-full text-xs p-3 bg-gray-50 dark:bg-gray-700 rounded-xl border border-gray-200 dark:border-gray-600">
        </div>
      </div>

      <div class="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm space-y-3">
        <h4 class="font-bold text-xs text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">Mode Operasi</h4>
        <div>
          <select id="setting-operation-mode" class="w-full text-xs p-3 bg-gray-50 dark:bg-gray-700 rounded-xl border border-gray-200 dark:border-gray-600">
            <option value="table" ${settings.operationMode === 'table' ? 'selected' : ''}>🪑 Mode Meja Tetap — 1 meja bisa multi grup</option>
            <option value="board" ${settings.operationMode === 'board' ? 'selected' : ''}>🔢 Mode Papan Nomor — bebas pilih tempat duduk</option>
          </select>
          <p class="text-[10px] text-gray-500 mt-1">Mengubah mode akan merestart tampilan. Data tetap aman.</p>
        </div>
      </div>

      <div class="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm space-y-3">
        <h4 class="font-bold text-xs text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">Keamanan & Tampilan</h4>
        <div>
          <label class="block text-xs font-semibold mb-1 text-gray-700 dark:text-gray-300">Batas Maksimal Diskon Kasir (%)</label>
          <input type="number" id="setting-max-discount" value="${settings.maxDiscountPercent}" class="w-full text-xs p-3 bg-gray-50 dark:bg-gray-700 rounded-xl border border-gray-200 dark:border-gray-600" ${!isOwner ? 'disabled' : ''}>
        </div>

        ${isOwner ? `
          <div class="pt-1">
            <button onclick="window.openChangePinModal()" class="w-full py-2.5 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 text-xs font-bold text-indigo-600 dark:text-indigo-300 rounded-xl">🔑 Ubah PIN Owner</button>
          </div>
        ` : ''}

        <div class="flex items-center justify-between pt-2">
          <span class="text-xs font-semibold text-gray-700 dark:text-gray-300">Mode Gelap (Dark Mode)</span>
          <button onclick="window.toggleDarkMode()" class="px-3 py-1.5 rounded-xl bg-gray-200 dark:bg-gray-700 text-xs font-bold">${settings.darkMode ? '🌙 AKTIF' : '☀️ NONAKTIF'}</button>
        </div>
      </div>

      <div class="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm space-y-3">
        <h4 class="font-bold text-xs text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">🖨️ Printer Bluetooth</h4>
        <p class="text-[11px] text-gray-500" id="printer-status-text">Status: <span id="printer-status-label" class="font-semibold ${settings.printerConnected ? 'text-emerald-600' : 'text-gray-400'}">${settings.printerConnected ? 'Terhubung' : 'Belum terhubung'}</span></p>
        ${settings.printerConnected ? `
          <p class="text-[11px] text-indigo-600 font-semibold">${escapeHtml(settings.printerName || '')}</p>
        ` : ''}
        <div class="grid grid-cols-2 gap-2">
          <button onclick="window.connectBluetoothPrinter()" class="py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl">🔍 Cari Printer</button>
          ${settings.printerConnected ? `<button onclick="window.disconnectBluetoothPrinter()" class="py-2.5 bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 font-bold text-xs rounded-xl border border-red-200 dark:border-red-800">🔌 Putuskan</button>` : ''}
        </div>
        <p class="text-[9px] text-gray-400 leading-tight">⚠️ Hanya printer BLE support. Untuk printer Bluetooth biasa, gunakan tombol "Cetak" (browser print dialog).</p>
      </div>

      <div class="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm space-y-2">
        <h4 class="font-bold text-xs text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">📦 Cadangan Data</h4>
        <p class="text-[11px] text-gray-500">Unduh data toko untuk cadangan atau pindah HP.</p>
        <div class="grid grid-cols-2 gap-2 pt-1">
          <button onclick="window.exportBackup()" class="py-2.5 bg-gray-100 dark:bg-gray-700 text-indigo-600 dark:text-indigo-300 font-bold text-xs rounded-xl hover:bg-gray-200">⬇️ Export (.json)</button>
          <button onclick="window.triggerImportJSON()" ${!isOwner ? 'disabled opacity-50' : ''} class="py-2.5 bg-gray-100 dark:bg-gray-700 text-indigo-600 dark:text-indigo-300 font-bold text-xs rounded-xl hover:bg-gray-200">⬆️ Import (.json)</button>
        </div>
      </div>

      ${isOwner ? `
        <button onclick="window.saveSettings()" class="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-2xl shadow-md">Simpan Pengaturan</button>
        <button onclick="window.resetAllData()" class="w-full py-3.5 bg-red-50 text-red-600 font-bold text-xs rounded-2xl border border-red-200 mt-2">⚠️ Reset Semua Data</button>
      ` : ''}
    </div>
  `;

  container.innerHTML = html;
}

/** @returns {void} */
export function handleSaveSettings() {
  const settings = getData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  settings.storeName = document.getElementById('setting-store-name').value.trim();
  settings.receiptFooter = document.getElementById('setting-footer-msg').value.trim();
  settings.operationMode = document.getElementById('setting-operation-mode').value;

  if (getState().isOwner) {
    settings.maxDiscountPercent = Math.max(0, parseFloat(document.getElementById('setting-max-discount').value) || 0);
  }
  setData(STORAGE_KEYS.SETTINGS, settings);
  if (getState().isOwner) logAudit('settings_save', 'Pengaturan toko disimpan');
  showToast('Pengaturan disimpan', '💾');
}

/** @returns {void} */
export function handleToggleDarkMode() {
  const settings = getData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  settings.darkMode = !settings.darkMode;
  setData(STORAGE_KEYS.SETTINGS, settings);
  if (settings.darkMode) document.documentElement.classList.add('dark');
  else document.documentElement.classList.remove('dark');
}

/** @returns {void} */
export function handleExportBackup() {
  const data = exportBackup();
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data, null, 2));
  const link = document.createElement('a');
  link.setAttribute("href", dataStr);
  link.setAttribute("download", `TOM_Backup_${Date.now()}.json`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  logAudit('backup_export', 'File backup diunduh');
  showToast('File backup berhasil diunduh', '📦');
}

/** @param {Event} event @returns {Promise<void>} */
export async function handleImportJSON(event) {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    const data = JSON.parse(text);

    const isValid =
      data &&
      Array.isArray(data.menu) && data.menu.length > 0 &&
      data.menu.every(m => typeof m.id === 'string' && typeof m.name === 'string' && typeof m.price === 'number') &&
      Array.isArray(data.tables) &&
      data.tables.every(t => typeof t.id === 'string' && typeof t.name === 'string') &&
      (!data.boards || Array.isArray(data.boards)) &&
      (!data.settings || typeof data.settings === 'object');

    if (!isValid) {
      showToast('Format file backup tidak valid — struktur data tidak cocok', '❌');
      return;
    }

    const confirmed = await showConfirmModal('Import Data', 'Seluruh data saat ini akan ditimpa! Lanjutkan?');
    if (!confirmed) return;
    doImport(data);
    logAudit('backup_import', 'Data dipulihkan dari file backup');
    showToast('Data berhasil dipulihkan!', '🎉');
    window.renderView();
  } catch (err) {
    showToast('Gagal membaca file — bukan JSON valid atau file rusak', '❌');
  }
}

/** @returns {Promise<void>} */
export async function handleResetAllData() {
  const confirmed = await showConfirmModal('Reset Data', 'Apakah Anda yakin ingin menghapus SEMUA data? Tindakan ini tidak bisa dibatalkan.');
  if (!confirmed) return;
  logAudit('data_reset', 'Semua data dihapus dan dikembalikan ke default');
  resetAllData();
  showToast('Data berhasil di-reset', '🔄');
}
