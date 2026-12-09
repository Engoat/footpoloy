// trade.js — échanges entre joueurs

import { BOARD, CELL_TYPE, getLeagueClubs } from '../data/board.js';
import { getPropertyState } from './state.js';
import { clearShares } from './shares.js';
import { unmortgageCost, payMortgageTransferFee } from './properties.js';
import { addEntry } from './log.js';

/**
 * Valide et exécute un échange entre deux joueurs.
 *
 * offer = {
 *   fromId: number,
 *   toId: number,
 *   fromMoney: number,
 *   toMoney: number,
 *   fromProperties: number[],   // ids
 *   toProperties: number[],
 *   fromCards: string[],        // ids de cartes Remontée directe
 *   toCards: string[],
 *   fromShares: [{ propertyId, pct }][],
 *   toShares: [{ propertyId, pct }][],
 * }
 */
export function executeTrade(state, offer) {
  const from = state.players[offer.fromId];
  const to   = state.players[offer.toId];

  // Validation des propriétés : aucune construction dans le championnat
  _validateProperties(state, offer.fromProperties, offer.fromId);
  _validateProperties(state, offer.toProperties, offer.toId);

  // Validation de l'argent
  if ((offer.fromMoney || 0) > from.money) throw new Error(`${from.name} n'a pas assez de liquide`);
  if ((offer.toMoney || 0) > to.money) throw new Error(`${to.name} n'a pas assez de liquide`);

  // Transfert d'argent
  from.money -= (offer.fromMoney || 0);
  from.money += (offer.toMoney || 0);
  to.money   -= (offer.toMoney || 0);
  to.money   += (offer.fromMoney || 0);

  // Transfert de propriétés from → to
  for (const propId of (offer.fromProperties || [])) {
    _transferProperty(state, propId, offer.fromId, offer.toId);
  }

  // Transfert de propriétés to → from
  for (const propId of (offer.toProperties || [])) {
    _transferProperty(state, propId, offer.toId, offer.fromId);
  }

  // Transfert de cartes Remontée directe from → to
  _transferCards(state, offer.fromId, offer.toId, offer.fromCards || []);
  _transferCards(state, offer.toId, offer.fromId, offer.toCards || []);

  // Transfert de parts from → to
  _transferShares(state, offer.fromId, offer.toId, offer.fromShares || []);
  _transferShares(state, offer.toId, offer.fromId, offer.toShares || []);

  addEntry(state.log, state.turnNumber,
    `Échange entre ${from.name} et ${to.name} conclu.`, 'trade');
}

function _validateProperties(state, propIds, ownerId) {
  for (const propId of propIds) {
    const cell = BOARD[propId];
    const prop = getPropertyState(state, propId);
    if (prop.ownerId !== ownerId) throw new Error(`${cell.name} n'appartient pas au joueur`);
    if (cell.type === CELL_TYPE.CLUB) {
      const clubs = getLeagueClubs(cell.league);
      if (clubs.some(c => getPropertyState(state, c.id).buildings > 0)) {
        throw new Error(`Des constructions existent dans le championnat de ${cell.name}`);
      }
    }
  }
}

function _transferProperty(state, propId, fromId, toId) {
  const cell = BOARD[propId];
  const prop = getPropertyState(state, propId);

  // Supprimer toutes les parts
  clearShares(state, propId);

  prop.ownerId = toId;

  // Si hypothéquée, le nouveau propriétaire paie les 10 %
  if (prop.mortgaged) {
    payMortgageTransferFee(state, toId, propId);
  }

  state.players[fromId].stats.propertiesOwned--;
  state.players[toId].stats.propertiesOwned++;

  addEntry(state.log, state.turnNumber,
    `${cell.name} transféré de ${state.players[fromId].name} à ${state.players[toId].name}.`, 'trade');
}

function _transferCards(state, fromId, toId, cardIds) {
  const from = state.players[fromId];
  const to   = state.players[toId];
  for (const cardId of cardIds) {
    const idx = from.getOutOfJailCards.indexOf(cardId);
    if (idx === -1) throw new Error(`Carte ${cardId} introuvable`);
    from.getOutOfJailCards.splice(idx, 1);
    to.getOutOfJailCards.push(cardId);
  }
}

function _transferShares(state, fromId, toId, sharesList) {
  for (const { propertyId, pct } of sharesList) {
    const prop = getPropertyState(state, propertyId);
    const share = prop.shares.find(s => s.playerId === fromId);
    if (!share || share.pct < pct) throw new Error('Parts insuffisantes');

    share.pct -= pct;
    if (share.pct === 0) prop.shares = prop.shares.filter(s => s.playerId !== fromId);

    // Si le destinataire est le propriétaire, les parts disparaissent
    if (toId !== prop.ownerId) {
      const existing = prop.shares.find(s => s.playerId === toId);
      if (existing) {
        existing.pct += pct;
      } else {
        prop.shares.push({ playerId: toId, pct });
      }
    }
  }
}
