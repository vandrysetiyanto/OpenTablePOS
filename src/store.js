const listeners = {};

const state = {
  isOwner: false,
  activeTab: 'tables',
  currentSessionId: null,
  currentTableId: null,
  historyFilterPeriod: 'today',
  selectedCategoryFilter: 'Semua',
  splitBillMode: 'equal',
  splitPeopleCount: 2,
  splitAssignments: {},
  splitPaidStatus: {},
  editingItemNoteIdx: null,
  liveTimerInterval: null
};

/** @returns {import('./constants.js').AppState} */
export function getState() {
  return /** @type {import('./constants.js').AppState} */ ({ ...state });
}

/** @param {Partial<import('./constants.js').AppState>} partial */
export function setState(partial) {
  Object.assign(state, partial);
  notify('stateChanged', state);
}

/** @param {string} event @param {Function} fn @returns {Function} */
export function on(event, fn) {
  if (!listeners[event]) listeners[event] = [];
  listeners[event].push(fn);
  return () => {
    listeners[event] = listeners[event].filter(l => l !== fn);
  };
}

function notify(event, data) {
  (listeners[event] || []).forEach(fn => fn(data));
}
