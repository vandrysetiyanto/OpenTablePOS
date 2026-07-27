/** @returns {void} */
export function printDirect() {
  window.print();
}

/** @param {string} elementId @returns {void} */
export function captureElementAsImage(elementId) {
  const element = document.getElementById(elementId);
  if (!element) return;

  if (typeof html2canvas !== 'undefined') {
    html2canvas(element, { scale: 2 }).then(canvas => {
      const link = document.createElement('a');
      link.download = `${elementId}-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    }).catch(() => {});
  }
}

/** @param {string} title @param {string} text @returns {string|undefined} */
export function shareText(title, text) {
  if (navigator.share) {
    navigator.share({ title, text }).catch(() => {});
  } else {
    navigator.clipboard.writeText(text);
    return 'clipboard';
  }
}

/** @param {import('../../constants.js').SessionData} session @returns {string} */
export function buildKitchenText(session) {
  if (!session) return '';
  let text = `👨‍🍳 *TIKET DAPUR*\n${session.bindLabel || session.tableName || '-'}`;
  text += `\nWaktu: ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  text += `\n--------------------------\n`;
  (session.items || []).forEach(i => {
    text += `• *${i.qty}x ${i.name}*\n`;
    if (i.note) text += `  └ 📌 Note: ${i.note}\n`;
  });
  return text;
}

/** @param {string} storeName @param {string} tableLabel @param {string} total @returns {string} */
export function buildReceiptText(storeName, tableLabel, total) {
  return `🧾 *STRUK PEMBAYARAN ${storeName}*\n${tableLabel}\nTotal: *${total}*\nTerima kasih!`;
}
