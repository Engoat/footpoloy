// log.js — journal d'événements (sans accès DOM)

export function createLog() {
  return { entries: [] };
}

/**
 * Ajoute une entrée au journal.
 * @param {object} log
 * @param {number} turn - numéro de tour
 * @param {string} message
 * @param {string} [type] - catégorie optionnelle (rent, buy, card, tax, etc.)
 */
export function addEntry(log, turn, message, type = 'info') {
  log.entries.push({ turn, message, type, timestamp: log.entries.length });
}

export function getLog(log) {
  return log.entries;
}
