import { STORAGE_KEYS } from './constants.js';

/** @template T @param {string} key @param {T} defaultValue @returns {T} */
export function getData(key, defaultValue) {
  const data = localStorage.getItem(key);
  if (!data) return defaultValue;
  try { return JSON.parse(data); } catch (e) { return defaultValue; }
}

/** @param {string} key @param {*} value */
export function setData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

/** @param {string} key */
export function removeData(key) {
  localStorage.removeItem(key);
}

export function clearAll() {
  localStorage.clear();
}

/** @returns {import('./constants.js').AppSettings} */
export function getSettings() {
  return getData(STORAGE_KEYS.SETTINGS, {});
}

/** @param {import('./constants.js').AppSettings} settings */
export function saveSettings(settings) {
  setData(STORAGE_KEYS.SETTINGS, settings);
}
