import { getData, setData } from '../storage.js';
import { STORAGE_KEYS, DEFAULT_SETTINGS } from '../constants.js';
import { formatRp, formatDateTime, escapeHtml } from '../format.js';

/**
 * Bluetooth Printer Service
 *
 * Supports:
 *   - Web Bluetooth API (BLE GATT) — for BLE-capable thermal printers
 *   - Falls back to window.print() when BT unavailable
 *
 * Most 58mm/80mm thermal printers from Epson, Star, Xprinter, Rongta
 * use Classic Bluetooth (SPP) which is NOT available via Web Bluetooth.
 * This implementation targets BLE-capable printers and falls back
 * gracefully to the browser print dialog.
 */

const SPP_SERVICE = '00001101-0000-1000-8000-00805f9b34fb';

let btDevice = null;
let btCharacteristic = null;
let btServer = null;

export function getPrinterStatus() {
  return {
    connected: btDevice !== null && btDevice.gatt?.connected,
    name: btDevice?.name || null
  };
}

export async function connectPrinter() {
  if (!navigator.bluetooth) {
    return { success: false, error: 'Web Bluetooth tidak didukung browser ini. Gunakan Chrome/Edge Android atau desktop.' };
  }

  try {
    btDevice = await navigator.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: [SPP_SERVICE]
    });

    btDevice.addEventListener('gattserverdisconnected', () => {
      btCharacteristic = null;
      btServer = null;
      const s = getData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
      s.printerConnected = false;
      s.printerName = '';
      setData(STORAGE_KEYS.SETTINGS, s);
    });

    btServer = await btDevice.gatt.connect();
    const service = await btServer.getPrimaryService(SPP_SERVICE);
    const characteristics = await service.getCharacteristics();

    if (characteristics.length === 0) {
      await btServer.disconnect();
      return { success: false, error: 'Printer tidak memiliki karakteristik yang dapat ditulis' };
    }

    btCharacteristic = characteristics[0];

    const s = getData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
    s.printerConnected = true;
    s.printerName = btDevice.name || 'Printer Bluetooth';
    setData(STORAGE_KEYS.SETTINGS, s);

    return { success: true, name: btDevice.name || 'Printer' };
  } catch (err) {
    btDevice = null;
    btServer = null;
    btCharacteristic = null;
    if (err.name === 'NotFoundError') {
      return { success: false, error: 'Tidak ada printer dipilih' };
    }
    return { success: false, error: err.message || 'Gagal koneksi Bluetooth' };
  }
}

export async function disconnectPrinter() {
  try {
    if (btServer) await btServer.disconnect();
  } catch { /* ignore */ }
  btDevice = null;
  btServer = null;
  btCharacteristic = null;
  const s = getData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  s.printerConnected = false;
  s.printerName = '';
  setData(STORAGE_KEYS.SETTINGS, s);
}

export async function printViaBluetooth(sessionId) {
  const sessions = getData(STORAGE_KEYS.SESSIONS, {});
  const session = sessions[sessionId];
  if (!session) return { success: false, error: 'Sesi tidak ditemukan' };

  const settings = getData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);

  if (!btCharacteristic || !btDevice?.gatt?.connected) {
    return { success: false, error: 'Printer tidak terhubung', fallback: true };
  }

  try {
    const data = buildESCReceipt(session, settings);
    const encoder = new TextEncoder();
    const bytes = encoder.encode(data);

    const mtu = 100;
    for (let i = 0; i < bytes.length; i += mtu) {
      const chunk = bytes.slice(i, Math.min(i + mtu, bytes.length));
      await btCharacteristic.writeValue(chunk);
    }

    return { success: true };
  } catch (err) {
    return { success: false, error: err.message || 'Gagal mencetak', fallback: true };
  }
}

function buildESCReceipt(session, settings) {
  const storeName = settings.storeName || 'CAFE RESTO';
  const footer = settings.receiptFooter || 'Terima kasih!';
  const line = '================================\n';
  const thin = '--------------------------------\n';

  let text = '';

  // Initialize printer
  text += '\x1b\x40';

  // Center align
  text += '\x1b\x61\x01';

  // Double height for store name
  text += '\x1b\x21\x10';
  text += storeName + '\n';
  text += '\x1b\x21\x00';

  text += session.sessionId + '\n';
  text += formatDateTime(new Date().toISOString()) + '\n';

  // Table / Order type
  text += thin;

  // Left align for items
  text += '\x1b\x61\x00';

  const bindLabel = session.bindLabel || session.tableName || 'Order';
  text += `${bindLabel} / ${session.orderType === 'takeaway' ? 'BUNGKUS' : 'DINE IN'}\n`;

  text += line;

  // Items
  (session.items || []).forEach(item => {
    const lineTotal = item.price * item.qty;
    text += `${item.qty}x ${item.name}\n`;
    text += `  ${formatRp(item.price)}    ${formatRp(lineTotal)}\n`;
    if (item.note) {
      text += `  * ${item.note}\n`;
    }
  });

  text += line;

  // Totals
  const subtotal = (session.items || []).reduce((s, i) => s + (i.price * i.qty), 0);
  let discountAmount = 0;
  if (session.discountType === 'percent') {
    discountAmount = (subtotal * (session.discountValue || 0)) / 100;
  } else {
    discountAmount = session.discountValue || 0;
  }
  const grandTotal = Math.max(0, subtotal - discountAmount);

  text += `Subtotal    ${formatRp(subtotal)}\n`;
  if (discountAmount > 0) {
    text += `Diskon      -${formatRp(discountAmount)}\n`;
  }
  text += `TOTAL       ${formatRp(grandTotal)}\n`;

  // Payment info
  text += thin;
  text += `Bayar: ${(session.paymentMethod || 'cash').toUpperCase()}\n`;
  text += `Dibayar: ${formatRp(session.paidAmount || 0)}\n`;
  if ((session.paidAmount || 0) > grandTotal) {
    text += `Kembali: ${formatRp((session.paidAmount || 0) - grandTotal)}\n`;
  }

  // Footer
  text += '\x1b\x61\x01';
  text += '\n' + footer + '\n';
  text += '\n\n';

  // Cut paper
  text += '\x1d\x56\x00';

  return text;
}

export function printViaBrowser(sessionId) {
  window.openReceiptModal(sessionId);
  setTimeout(() => window.print(), 300);
}
