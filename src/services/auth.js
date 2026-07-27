import { getState, setState } from '../store.js';
import { STORAGE_KEYS } from '../constants.js';

const DEFAULT_PIN = '1234';

async function hashPin(pin) {
  const encoder = new TextEncoder();
  const data = encoder.encode(pin);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

let pinAttempts = 0;
const MAX_PIN_ATTEMPTS = 5;
let pinLockedUntil = null;

/** @param {string} inputPin @returns {Promise<boolean>} */
export async function verifyPin(inputPin) {
  // Rate limiting
  if (pinLockedUntil && Date.now() < pinLockedUntil) {
    const waitSec = Math.ceil((pinLockedUntil - Date.now()) / 1000);
    throw new Error(`Terlalu banyak percobaan. Coba lagi ${waitSec} detik.`);
  }

  const storedPin = localStorage.getItem(STORAGE_KEYS.PIN) || DEFAULT_PIN;
  const hashedInput = await hashPin(inputPin.trim());

  let isValid = false;

  if (storedPin.length === 64) {
    // Already hashed
    isValid = storedPin === hashedInput;
  } else {
    // Legacy plaintext — migrate on success
    isValid = inputPin.trim() === storedPin;
    if (isValid) {
      localStorage.setItem(STORAGE_KEYS.PIN, hashedInput);
    }
  }

  if (isValid) {
    pinAttempts = 0;
    pinLockedUntil = null;
    setState({ isOwner: true });
    return true;
  }

  pinAttempts++;
  if (pinAttempts >= MAX_PIN_ATTEMPTS) {
    pinLockedUntil = Date.now() + 30000; // lock 30 detik
    pinAttempts = 0;
    throw new Error(`PIN salah 5x. Akun terkunci 30 detik.`);
  }

  const remaining = MAX_PIN_ATTEMPTS - pinAttempts;
  throw new Error(`PIN Salah! Sisa ${remaining} percobaan.`);
}

/** @returns {'logged_out'|'show_pin_modal'} */
export function toggleOwnerMode() {
  const { isOwner } = getState();
  if (isOwner) {
    setState({ isOwner: false });
    return 'logged_out';
  }
  return 'show_pin_modal';
}

/** @returns {Promise<boolean>} */
export async function isDefaultPin() {
  const storedPin = localStorage.getItem(STORAGE_KEYS.PIN) || DEFAULT_PIN;
  if (storedPin.length === 64) {
    const defaultHash = await hashPin(DEFAULT_PIN);
    return storedPin === defaultHash;
  }
  return storedPin === DEFAULT_PIN;
}

/** @param {string} newPin @returns {Promise<boolean>} */
export async function saveNewPin(newPin) {
  if (newPin.length < 4) return false;
  const hashed = await hashPin(newPin);
  localStorage.setItem(STORAGE_KEYS.PIN, hashed);
  return true;
}

/** @private — exposed for testing */
export function resetPinAttempts() {
  pinAttempts = 0;
  pinLockedUntil = null;
}

export function updateOwnerUI() {
  const { isOwner } = getState();
  const badge = document.getElementById('header-mode-badge');
  const toggleIcon = document.getElementById('owner-toggle-icon');
  const toggleText = document.getElementById('owner-toggle-text');

  if (isOwner) {
    badge.innerHTML = `<span class="inline-block w-2 h-2 rounded-full bg-amber-500 mr-1 animate-pulse"></span> Mode Owner`;
    badge.className = 'text-xs text-amber-600 dark:text-amber-400 font-bold flex items-center';
    toggleIcon.innerText = '🔓';
    toggleText.innerText = 'Keluar Owner';
  } else {
    badge.innerHTML = `<span class="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-1 animate-pulse"></span> Mode Kasir`;
    badge.className = 'text-xs text-indigo-600 dark:text-indigo-400 font-medium flex items-center';
    toggleIcon.innerText = '🔒';
    toggleText.innerText = 'Mode Owner';
  }
}
