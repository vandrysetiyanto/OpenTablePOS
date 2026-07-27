let toastTimer = null;

/** @param {string} text @param {string} [icon] @returns {void} */
export function showToast(text, icon = '✨') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  document.getElementById('toast-text').innerText = text;
  document.getElementById('toast-icon').innerText = icon;

  container.classList.remove('opacity-0', '-translate-y-4');
  container.classList.add('opacity-100', 'translate-y-0');

  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    container.classList.remove('opacity-100', 'translate-y-0');
    container.classList.add('opacity-0', '-translate-y-4');
  }, 2200);
}
