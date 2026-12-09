// relegation.js — gestion de la Relégation (prison)

import { CONFIG } from '../data/config.js';
import { addEntry } from './log.js';

/**
 * Envoie un joueur en Relégation.
 * Ne touche pas les Droits TV.
 */
export function sendToRelegation(state, playerId) {
  const player = state.players[playerId];
  player.position = CONFIG.JAIL_POSITION;
  player.inJail = true;
  player.jailTurns = 0;
  player.consecutiveDoubles = 0;
  addEntry(state.log, state.turnNumber, `${player.name} est relégué !`, 'jail');
}

/**
 * Tente de sortir par un double.
 * @param {{ isDouble: boolean, total: number }} dice
 * @returns {boolean} true si sorti
 */
export function tryEscapeByDouble(state, playerId, dice) {
  const player = state.players[playerId];
  if (!player.inJail) return false;

  if (dice.isDouble) {
    _escapeJail(state, player, dice.total);
    // Après sortie par double, on ne rejoue pas
    player.consecutiveDoubles = 0;
    return true;
  }

  // Incrémenter les tours en Relégation
  player.jailTurns++;

  // 3e tour sans double → sortie forcée
  if (player.jailTurns >= CONFIG.JAIL_MAX_TURNS) {
    _forcedEscape(state, player, dice.total);
    return true; // sorti (de force)
  }

  addEntry(state.log, state.turnNumber,
    `${player.name} reste en Relégation (tour ${player.jailTurns}/${CONFIG.JAIL_MAX_TURNS}).`, 'jail');
  return false;
}

/**
 * Sortir en payant 50 M€ (avant le lancer).
 */
export function escapeByPayment(state, playerId) {
  const player = state.players[playerId];
  if (!player.inJail) throw new Error('Pas en Relégation');
  if (player.money < CONFIG.JAIL_FINE) throw new Error('Fonds insuffisants');

  player.money -= CONFIG.JAIL_FINE;
  state.cagnotte += CONFIG.JAIL_FINE;
  player.inJail = false;
  player.jailTurns = 0;

  addEntry(state.log, state.turnNumber,
    `${player.name} paie ${CONFIG.JAIL_FINE} M€ et sort de Relégation.`, 'jail');
}

/**
 * Sortir avec une carte Remontée directe (avant le lancer).
 */
export function escapeByCard(state, playerId) {
  const player = state.players[playerId];
  if (!player.inJail) throw new Error('Pas en Relégation');
  if (player.getOutOfJailCards.length === 0) throw new Error('Pas de carte Remontée directe');

  const cardId = player.getOutOfJailCards.shift();
  player.inJail = false;
  player.jailTurns = 0;

  // Retourner la carte sous son paquet d'origine
  _returnCardToDeck(state, cardId);

  addEntry(state.log, state.turnNumber,
    `${player.name} utilise une carte Remontée directe et sort de Relégation.`, 'jail');
}

/**
 * Sortie forcée au 3e tour (le joueur paie et avance du lancer).
 */
function _forcedEscape(state, player, diceTotal) {
  if (player.money < CONFIG.JAIL_FINE) {
    // Mode dette géré en dehors
    throw new Error(`DEBT:${CONFIG.JAIL_FINE}`);
  }
  player.money -= CONFIG.JAIL_FINE;
  state.cagnotte += CONFIG.JAIL_FINE;
  _escapeJail(state, player, diceTotal);
  addEntry(state.log, state.turnNumber,
    `${player.name} sort de Relégation de force (paie ${CONFIG.JAIL_FINE} M€).`, 'jail');
}

function _escapeJail(state, player, diceTotal) {
  player.inJail = false;
  player.jailTurns = 0;
  player.position = (CONFIG.JAIL_POSITION + diceTotal) % CONFIG.BOARD_SIZE;
  addEntry(state.log, state.turnNumber,
    `${player.name} sort de Relégation et avance en case ${player.position}.`, 'jail');
}

function _returnCardToDeck(state, cardId) {
  const deck = cardId.startsWith('M') ? state.decks.mercato : state.decks.fifa;
  deck.push({ id: cardId }); // la carte complète est dans le paquet, on la remet
}
