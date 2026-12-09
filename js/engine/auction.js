// auction.js — enchères

import { BOARD } from '../data/board.js';
import { CONFIG } from '../data/config.js';
import { getPropertyState, activePlayers } from './state.js';
import { addEntry } from './log.js';

/**
 * Démarre une enchère pour une propriété.
 * @returns {object} auctionState
 */
export function startAuction(state, propertyId) {
  const cell = BOARD[propertyId];
  const eligible = activePlayers(state).map(p => p.id);

  const auction = {
    propertyId,
    eligible,           // joueurs encore en lice
    currentBid: 0,
    currentBidder: null,
    turnIndex: 0,       // index dans eligible
    resolved: false,
  };

  state.pendingAuction = auction;
  addEntry(state.log, state.turnNumber, `Enchère ouverte pour ${cell.name}.`, 'auction');
  return auction;
}

/**
 * Retourne l'id du joueur dont c'est le tour de miser.
 */
export function currentAuctionBidder(state) {
  const a = state.pendingAuction;
  if (!a || a.resolved) return null;
  return a.eligible[a.turnIndex % a.eligible.length];
}

/**
 * Un joueur mise.
 */
export function placeBid(state, playerId, amount) {
  const a = state.pendingAuction;
  if (!a || a.resolved) throw new Error('Pas d\'enchère en cours');

  const currentId = currentAuctionBidder(state);
  if (currentId !== playerId) throw new Error('Pas ton tour de miser');

  if (amount < CONFIG.AUCTION_MIN_BID) throw new Error(`Mise minimale : ${CONFIG.AUCTION_MIN_BID}`);
  if (amount <= a.currentBid) throw new Error(`Doit dépasser la mise actuelle (${a.currentBid})`);
  if (amount - a.currentBid < CONFIG.AUCTION_MIN_INCREMENT && a.currentBid > 0) {
    throw new Error(`Incrément minimal : ${CONFIG.AUCTION_MIN_INCREMENT}`);
  }

  const player = state.players[playerId];
  if (amount > player.money) throw new Error('Mise supérieure au liquide disponible');

  a.currentBid = amount;
  a.currentBidder = playerId;
  addEntry(state.log, state.turnNumber, `${player.name} mise ${amount} M€.`, 'auction');

  _advanceAuction(a, playerId);
}

/**
 * Un joueur passe.
 */
export function passBid(state, playerId) {
  const a = state.pendingAuction;
  if (!a || a.resolved) throw new Error('Pas d\'enchère en cours');

  const currentId = currentAuctionBidder(state);
  if (currentId !== playerId) throw new Error('Pas ton tour de miser');

  const player = state.players[playerId];
  addEntry(state.log, state.turnNumber, `${player.name} passe l'enchère.`, 'auction');

  // Retirer ce joueur des éligibles
  a.eligible = a.eligible.filter(id => id !== playerId);
  // Ajuster turnIndex
  if (a.turnIndex >= a.eligible.length) a.turnIndex = 0;

  _checkAuctionResolution(state);
}

/**
 * Avance au prochain enchérisseur (sans exclure personne).
 */
function _advanceAuction(a, lastBidder) {
  const idx = a.eligible.indexOf(lastBidder);
  a.turnIndex = (idx + 1) % a.eligible.length;
}

/**
 * Vérifie si l'enchère est terminée (0 ou 1 enchérisseur restant).
 */
function _checkAuctionResolution(state) {
  const a = state.pendingAuction;
  if (a.eligible.length <= 1) {
    resolveAuction(state);
  }
}

/**
 * Résout l'enchère : transfère la propriété au gagnant ou laisse à la banque.
 */
export function resolveAuction(state) {
  const a = state.pendingAuction;
  if (!a || a.resolved) return null;

  a.resolved = true;
  state.pendingAuction = null;

  const cell = BOARD[a.propertyId];
  const prop = getPropertyState(state, a.propertyId);

  if (a.currentBidder === null || a.currentBid === 0) {
    addEntry(state.log, state.turnNumber, `Enchère pour ${cell.name} : aucun enchérisseur. La propriété reste à la banque.`, 'auction');
    return null;
  }

  const winner = state.players[a.currentBidder];
  winner.money -= a.currentBid;
  prop.ownerId = a.currentBidder;
  winner.stats.propertiesOwned++;

  addEntry(state.log, state.turnNumber, `${winner.name} remporte l'enchère pour ${cell.name} avec ${a.currentBid} M€.`, 'auction');
  return a.currentBidder;
}
