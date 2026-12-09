// bankruptcy.js — faillite et élimination d'un joueur

import { BOARD, CELL_TYPE, getLeagueClubs } from '../data/board.js';
import { getPropertyState } from './state.js';
import { clearShares } from './shares.js';
import { sellBuilding, unmortgageCost, payMortgageTransferFee } from './properties.js';
import { cancelLoansOnBorrowerBankruptcy, transferCreditsOnLenderBankruptcy, cancelCreditsOnLenderBankruptcy } from './loans.js';
import { startAuction } from './auction.js';
import { addEntry } from './log.js';
import { CONFIG } from '../data/config.js';

/**
 * Déclare la faillite d'un joueur.
 *
 * @param {object} state
 * @param {number} bankruptId  - joueur en faillite
 * @param {number|null} creditorId - null si faillite envers la banque
 * @param {number|null} exceptLoanId - prêt déclencheur de la faillite (non annulé)
 */
export function declareBankruptcy(state, bankruptId, creditorId, exceptLoanId = null) {
  const bankrupt = state.players[bankruptId];

  addEntry(state.log, state.turnNumber,
    `${bankrupt.name} déclare faillite${creditorId !== null ? ` envers ${state.players[creditorId].name}` : ' envers la banque'}.`, 'bankruptcy');

  // 1. Annuler les prêts reçus (sauf le prêt déclencheur)
  cancelLoansOnBorrowerBankruptcy(state, bankruptId, exceptLoanId);

  if (creditorId !== null) {
    _bankruptcyToPlayer(state, bankruptId, creditorId);
  } else {
    _bankruptcyToBank(state, bankruptId);
  }

  // 2. Gérer les créances accordées par le joueur en faillite
  if (creditorId !== null) {
    transferCreditsOnLenderBankruptcy(state, bankruptId, creditorId);
  } else {
    cancelCreditsOnLenderBankruptcy(state, bankruptId);
  }

  // 3. Éliminer le joueur
  bankrupt.isActive = false;
  addEntry(state.log, state.turnNumber, `${bankrupt.name} est éliminé.`, 'bankruptcy');

  // 4. Vérifier la fin de partie
  return checkEndGame(state);
}

/**
 * Faillite envers un joueur.
 */
function _bankruptcyToPlayer(state, bankruptId, creditorId) {
  const bankrupt = state.players[bankruptId];
  const creditor = state.players[creditorId];

  // Revendre toutes les constructions → produit au créancier
  _sellAllBuildings(state, bankruptId, creditorId);

  // Transférer propriétés
  for (const [id, prop] of Object.entries(state.properties)) {
    if (prop.ownerId !== bankruptId) continue;
    const propId = parseInt(id, 10);
    const cell = BOARD[propId];

    // Supprimer les parts
    clearShares(state, propId);

    prop.ownerId = creditorId;
    creditor.stats.propertiesOwned++;
    bankrupt.stats.propertiesOwned--;

    // Propriété hypothéquée : le créancier paie les 10 %
    if (prop.mortgaged) {
      const fee = Math.ceil(cell.mortgageValue * CONFIG.UNMORTGAGE_INTEREST);
      if (creditor.money >= fee) {
        creditor.money -= fee;
      }
      // Si le créancier n'a pas les fonds, la règle ne dit pas qu'il fait faillite
      // → il reçoit quand même la propriété (décision D-001)
    }
  }

  // Transférer cartes Remontée directe
  for (const cardId of bankrupt.getOutOfJailCards) {
    creditor.getOutOfJailCards.push(cardId);
  }
  bankrupt.getOutOfJailCards = [];

  // Transférer les parts détenues par le failli
  _transferSharesOnBankruptcy(state, bankruptId, creditorId);

  // Transférer le liquide restant
  creditor.money += bankrupt.money;
  bankrupt.money = 0;
}

/**
 * Faillite envers la banque.
 */
function _bankruptcyToBank(state, bankruptId) {
  const bankrupt = state.players[bankruptId];

  // Constructions retournent à la banque
  for (const [id, prop] of Object.entries(state.properties)) {
    if (prop.ownerId !== bankruptId) continue;
    const propId = parseInt(id, 10);
    const cell = BOARD[propId];

    if (cell.type === CELL_TYPE.CLUB && prop.buildings > 0) {
      if (prop.buildings === 5) {
        state.bank.sngStock++;
      } else {
        state.bank.ceStock += prop.buildings;
      }
      prop.buildings = 0;
    }

    // Supprimer les parts
    clearShares(state, propId);

    // Retirer l'hypothèque si elle existe (la propriété va aux enchères sans hypothèque)
    prop.mortgaged = false;
    prop.ownerId = null;
    bankrupt.stats.propertiesOwned--;

    // Mettre en enchère
    startAuction(state, propId);
  }

  // Cartes Remontée directe retournent sous leur paquet
  for (const cardId of bankrupt.getOutOfJailCards) {
    _returnCardToDeck(state, cardId);
  }
  bankrupt.getOutOfJailCards = [];

  // Parts détenues disparaissent
  _clearPlayerShares(state, bankruptId);

  bankrupt.money = 0;
}

/**
 * Revend toutes les constructions du joueur en faillite.
 * Le produit de la vente va au créancier (pas au failli).
 */
function _sellAllBuildings(state, bankruptId, creditorId) {
  const creditor = state.players[creditorId];

  for (const [id, prop] of Object.entries(state.properties)) {
    if (prop.ownerId !== bankruptId) continue;
    const propId = parseInt(id, 10);
    const cell = BOARD[propId];

    if (cell.type !== CELL_TYPE.CLUB || prop.buildings === 0) continue;

    let refund = 0;
    if (prop.buildings === 5) {
      refund = Math.floor(cell.buildCost * CONFIG.SELL_BUILDING_RATE);
      state.bank.sngStock++;
      prop.buildings = 0;
    } else {
      while (prop.buildings > 0) {
        refund += Math.floor(cell.buildCost * CONFIG.SELL_BUILDING_RATE);
        state.bank.ceStock++;
        prop.buildings--;
      }
    }
    creditor.money += refund;
  }
}

/**
 * Transfère les parts détenues par le failli.
 * - Envers joueur : parts → créancier (si créancier = proprio, disparaissent)
 */
function _transferSharesOnBankruptcy(state, bankruptId, creditorId) {
  for (const [id, prop] of Object.entries(state.properties)) {
    const share = prop.shares.find(s => s.playerId === bankruptId);
    if (!share) continue;

    prop.shares = prop.shares.filter(s => s.playerId !== bankruptId);

    if (creditorId === prop.ownerId) continue; // disparaissent

    const existing = prop.shares.find(s => s.playerId === creditorId);
    if (existing) {
      existing.pct += share.pct;
    } else {
      prop.shares.push({ playerId: creditorId, pct: share.pct });
    }

    // Vérifier le plafond 49 %
    const total = prop.shares.reduce((sum, s) => sum + s.pct, 0);
    if (total > CONFIG.MAX_SHARES_PCT) {
      // Tronquer (ne peut pas normalement arriver, mais sécurité)
      const excess = total - CONFIG.MAX_SHARES_PCT;
      const credShare = prop.shares.find(s => s.playerId === creditorId);
      if (credShare) credShare.pct = Math.max(0, credShare.pct - excess);
    }
  }
}

/**
 * Supprime toutes les parts détenues par un joueur (faillite envers banque).
 */
function _clearPlayerShares(state, playerId) {
  for (const prop of Object.values(state.properties)) {
    prop.shares = prop.shares.filter(s => s.playerId !== playerId);
  }
}

function _returnCardToDeck(state, cardId) {
  const deck = cardId.startsWith('M') ? state.decks.mercato : state.decks.fifa;
  deck.push({ id: cardId });
}

/**
 * Vérifie si la partie est terminée (1 seul joueur actif).
 * @returns {object|null} { winnerId } ou null
 */
export function checkEndGame(state) {
  const active = state.players.filter(p => p.isActive);
  if (active.length === 1) {
    state.winner = active[0].id;
    state.phase = 'end';
    addEntry(state.log, state.turnNumber, `${active[0].name} remporte la partie !`, 'win');
    return { winnerId: active[0].id };
  }
  // Limite de tours (simulation)
  if (state.turnNumber > CONFIG.SIMULATION_TURN_LIMIT) {
    const richest = active.reduce((a, b) => (a.money > b.money ? a : b));
    state.winner = richest.id;
    state.phase = 'end';
    addEntry(state.log, state.turnNumber, `Limite de tours atteinte — ${richest.name} gagne !`, 'win');
    return { winnerId: richest.id };
  }
  return null;
}
