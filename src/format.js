/** @param {*} str @returns {string} */
export function escapeHtml(str) {
  if (str == null) return '';
  return String(str).replace(/[&<>"']/g, (c) => {
    switch (c) {
      case '&': return '&amp;';
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '"': return '&quot;';
      case "'": return '&#039;';
      default: return c;
    }
  });
}

/** @param {number} amount @returns {string} */
export function formatRp(amount) {
  return 'Rp ' + Math.max(0, Math.round(amount || 0)).toLocaleString('id-ID');
}

/** @param {string} startTime @returns {number} */
export function getElapsedMinutes(startTime) {
  if (!startTime) return 0;
  const diffMs = Date.now() - new Date(startTime).getTime();
  return Math.max(0, Math.floor(diffMs / 60000));
}

/** @param {number} minutes @returns {string} */
export function formatDuration(minutes) {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}j ${m}m`;
}

/** @param {string} dateStr @returns {string} */
export function formatDateTime(dateStr) {
  return new Date(dateStr).toLocaleString('id-ID');
}

/** @param {string} dateStr @returns {string} */
export function formatTimeShort(dateStr) {
  return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/** @param {string} dateStr @returns {string} */
export function formatDateShort(dateStr) {
  return new Date(dateStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}
