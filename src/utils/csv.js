import { formatRp } from '../format.js';

/** @param {import('../../constants.js').HistoryEntry[]} history @returns {boolean} */
export function exportHistoryCSV(history) {
  if (!history || history.length === 0) return false;

  let csvContent = "data:text/csv;charset=utf-8,ID Transaksi,Tanggal,Meja/Papan,Tipe Pesanan,Metode Bayar,Total (Rp),Modal (Rp),Laba Kotor (Rp)\n";

  history.forEach(h => {
    const dateStr = new Date(h.endTime).toLocaleString('id-ID').replace(',', '');
    const label = h.bindLabel || h.tableName || '-';
    const cogs = (h.items || []).reduce((s, item) => s + (item.qty * (item.costPrice || 0)), 0);
    const profit = h.grandTotal - cogs;
    csvContent += `"${h.id}","${dateStr}","${label}","${h.orderType}","${h.paymentMethod}",${h.grandTotal},${cogs},${profit}\n`;
  });

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `Laporan_Penjualan_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  link.remove();

  return true;
}
