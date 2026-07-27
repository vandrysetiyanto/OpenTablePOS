import { getData, setData } from '../storage.js';

const AUDIT_KEY = 'tom_audit_log';
const MAX_ENTRIES = 200;

/** @param {string} action @param {string} detail */
export function logAudit(action, detail) {
  const log = getData(AUDIT_KEY, []);
  log.unshift({
    timestamp: new Date().toISOString(),
    action,
    detail
  });
  if (log.length > MAX_ENTRIES) log.length = MAX_ENTRIES;
  setData(AUDIT_KEY, log);
}

export function getAuditLog() {
  return getData(AUDIT_KEY, []);
}

export function clearAuditLog() {
  setData(AUDIT_KEY, []);
}
