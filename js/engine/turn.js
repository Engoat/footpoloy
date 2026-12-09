// turn.js — machine à états d'un tour de jeu

import { BOARD, CELL_TYPE } from '../data/board.js';
import { CONFIG } from '../data/config.js';
import { CARD_DECK } from '../data/cards.js';
import { getPropertyState, currentPlayer, activePlayers } from './state.js';
import { rollDice } from './dice.js';
import { calculateRent } from './rent.js';
import { buyProperty } from './properties.js';
import { startAuction } from './auction.js';
import { distributeRent, sharesStatus } from './shares.js';
import { drawCard, executeCard } from './cards.js';
import { sendToRelegation, tryEscapeByDouble, escapeByPayment, escapeByCard } from './relegation.js';
import { checkEndGame } from './bankruptcy.js';
import { tickLoans, collectDueLoans } from './loans.js';
import { addEntry } from './log.js';

// ─── Début de tour ─────────────────────────────────────────────────────────────

/**
 * Prépare le début du tour d'un joueur :
 * - Prélève les prêts échus
 * - Change la phase à 'roll'
 */
export function beginTurn(state) {
  const player = currentPlayer(state);
  state.phase = 'roll';

  // Prélever les prêts échus
  try {
    collectDueLoans(state, player.id);
  } catch (e) {
    if (e.message.startsWith('DEBT:')) {
      state.phase = 'debt';
      state.pendingDebt = {
        amount: parseInt(e.message.split(':')[1], 10),
        creditorId: null, // envers la banque (prêt)
      };
    } else throw e;
  }
}

// ─── Lancer de dés ────────────────────────────────────────────────────────────

/**
 * Lance les dés et déplace le joueur.
 * @param {function} rng
 * @returns {object} résultat du lancer et de la résolution de case
 */
export function doRoll(state, rng) {
  const player = currentPlayer(state);
  if (state.phase !== 'roll') throw new Error('Pas le bon moment pour lancer');

  const dice = rollDice(rng);
  state.lastDice = dice;

  addEntry(state.log, state.turnNumber,
    `${player.name} lance ${dice.die1} + ${dice.die2} = ${dice.total}${dice.isDouble ? ' (double !)' : ''}.`, 'dice');

  // Gestion des doubles consécutifs
  if (dice.isDouble) {
    player.consecutiveDoubles++;
    if (player.consecutiveDoubles >= CONFIG.MAX_DOUBLES_IN_ROW) {
      sendToRelegation(state, player.id);
      state.phase = 'action';
      return { dice, jailed: true };
    }
  } else {
    player.consecutiveDoubles = 0;
  }

  // En Relégation : tentative de sortie
  if (player.inJail) {
    const escaped = tryEscapeByDouble(state, player.id, dice);
    if (!escaped) {
      state.phase = 'action'; // reste en Relégation, fin de tour
      return { dice, jailed: true, escaped: false };
    }
    // Si sorti par double ou forcé, on résout la case
    state.phase = 'resolve';
    return { dice, escaped: true, ..._resolveCell(state, player, dice) };
  }

  // Déplacement normal
  const oldPos = player.position;
  player.position = (oldPos + dice.total) % CONFIG.BOARD_SIZE;

  // Passage par les Droits TV
  if (player.position < oldPos || player.position === 0) {
    if (oldPos !== 0) { // évite de compter deux fois si on est déjà sur 0
      player.money += CONFIG.GO_MONEY;
      addEntry(state.log, state.turnNumber,
        `${player.name} passe par les Droits TV (+${CONFIG.GO_MONEY} M€).`, 'go');
    }
  }

  state.phase = 'resolve';
  const cellResult = _resolveCell(state, player, dice);

  return { dice, ...cellResult };
}

// ─── Résolution de case ───────────────────────────────────────────────────────

function _resolveCell(state, player, dice) {
  const cell = BOARD[player.position];

  addEntry(state.log, state.turnNumber,
    `${player.name} arrive sur ${cell.name} (case ${player.position}).`, 'move');

  switch (cell.type) {
    case CELL_TYPE.GO:
      // Droits TV : déjà géré au passage
      if (player.position === 0) {
        player.money += CONFIG.GO_MONEY;
        addEntry(state.log, state.turnNumber,
          `${player.name} s'arrête sur les Droits TV (+${CONFIG.GO_MONEY} M€).`, 'go');
      }
      state.phase = 'action';
      return { cellType: 'go' };

    case CELL_TYPE.CLUB:
    case CELL_TYPE.STADIUM:
    case CELL_TYPE.EQUIPMENTIER:
      return _resolveProperty(state, player, cell, dice);

    case CELL_TYPE.CARD_MERCATO:
      return _resolveCard(state, player, CARD_DECK.MERCATO, dice);

    case CELL_TYPE.CARD_FIFA:
      return _resolveCard(state, player, CARD_DECK.FIFA, dice);

    case CELL_TYPE.TAX:
      return _resolveTax(state, player, cell);

    case CELL_TYPE.GO_TO_JAIL:
      sendToRelegation(state, player.id);
      state.phase = 'action';
      return { cellType: 'go_to_jail' };

    case CELL_TYPE.FREE_PARKING:
      return _resolveFreeParking(state, player);

    case CELL_TYPE.JAIL:
      // Simple visite
      addEntry(state.log, state.turnNumber, `${player.name} est en visite.`, 'info');
      state.phase = 'action';
      return { cellType: 'jail_visit' };

    default:
      state.phase = 'action';
      return {};
  }
}

function _resolveProperty(state, player, cell, dice) {
  const prop = getPropertyState(state, cell.id);

  if (prop.ownerId === null) {
    // Propriété libre : proposer l'achat
    state.phase = 'buy';
    return { cellType: cell.type, propertyId: cell.id, price: cell.price, canBuy: true };
  }

  if (prop.ownerId === player.id) {
    // Propre propriété
    state.phase = 'action';
    return { cellType: cell.type, propertyId: cell.id, ownProperty: true };
  }

  if (prop.mortgaged) {
    addEntry(state.log, state.turnNumber, `${cell.name} est hypothéquée, pas de loyer.`, 'rent');
    state.phase = 'action';
    return { cellType: cell.type, propertyId: cell.id, mortgaged: true };
  }

  // Loyer
  const rent = calculateRent(state, cell.id, dice.total);

  if (prop.shares.length > 0 && sharesStatus(state, cell.id) === 'active') {
    return _payRentWithShares(state, player, cell, prop, rent);
  }

  return _paySimpleRent(state, player, cell, prop, rent);
}

function _paySimpleRent(state, player, cell, prop, rent) {
  const owner = state.players[prop.ownerId];

  if (player.money < rent) {
    state.phase = 'debt';
    state.pendingDebt = { amount: rent, creditorId: prop.ownerId };
    return { cellType: cell.type, propertyId: cell.id, rent, debtMode: true };
  }

  player.money -= rent;
  owner.money += rent;
  owner.stats.totalRentCollected += rent;

  addEntry(state.log, state.turnNumber,
    `${player.name} paie ${rent} M€ de loyer à ${owner.name} pour ${cell.name}.`, 'rent');

  state.phase = 'action';
  return { cellType: cell.type, propertyId: cell.id, rent };
}

function _payRentWithShares(state, player, cell, prop, rent) {
  const { paid, distributions } = distributeRent(prop, player.id, rent);

  if (player.money < paid) {
    state.phase = 'debt';
    state.pendingDebt = { amount: paid, creditorId: prop.ownerId };
    return { cellType: cell.type, propertyId: cell.id, rent: paid, debtMode: true };
  }

  player.money -= paid;

  let log = `${player.name} paie ${paid} M€ sur ${cell.name} → `;
  for (const dist of distributions) {
    state.players[dist.playerId].money += dist.amount;
    if (dist.playerId === prop.ownerId) {
      state.players[prop.ownerId].stats.totalRentCollected += dist.amount;
    }
    log += `${state.players[dist.playerId].name}: ${dist.amount} M€, `;
  }

  addEntry(state.log, state.turnNumber, log.replace(/, $/, '.'), 'rent');
  state.phase = 'action';
  return { cellType: cell.type, propertyId: cell.id, rent: paid, distributions };
}

function _resolveCard(state, player, deck, dice) {
  const card = drawCard(state, deck);
  addEntry(state.log, state.turnNumber,
    `${player.name} tire : « ${card.text} »`, 'card');

  try {
    const result = executeCard(state, card, player.id, dice);
    state.phase = result.pendingPurchase ? 'buy' : 'action';
    if (result.rentDue > 0) {
      // Payer le loyer issu d'une carte
      const prop = getPropertyState(state, player.position);
      if (player.money < result.rentDue) {
        state.phase = 'debt';
        state.pendingDebt = { amount: result.rentDue, creditorId: prop.ownerId };
      } else {
        player.money -= result.rentDue;
        if (prop.ownerId !== null) state.players[prop.ownerId].money += result.rentDue;
      }
    }
    return { cellType: 'card', card, ...result };
  } catch (e) {
    if (e.message.startsWith('DEBT:')) {
      const amount = parseInt(e.message.split(':')[1], 10);
      state.phase = 'debt';
      state.pendingDebt = { amount, creditorId: null };
      return { cellType: 'card', card, debtMode: true, debtAmount: amount };
    }
    throw e;
  }
}

function _resolveTax(state, player, cell) {
  if (player.money < cell.amount) {
    state.phase = 'debt';
    state.pendingDebt = { amount: cell.amount, creditorId: null };
    return { cellType: 'tax', amount: cell.amount, debtMode: true };
  }

  player.money -= cell.amount;
  state.cagnotte += cell.amount;

  addEntry(state.log, state.turnNumber,
    `${player.name} paie ${cell.amount} M€ (${cell.name}) → cagnotte. Cagnotte : ${state.cagnotte} M€.`, 'tax');

  state.phase = 'action';
  return { cellType: 'tax', amount: cell.amount };
}

function _resolveFreeParking(state, player) {
  const prize = state.cagnotte;
  state.cagnotte = 0;
  player.money += prize;

  addEntry(state.log, state.turnNumber,
    `${player.name} s'arrête sur la Trêve Internationale et remporte la cagnotte : ${prize} M€ !`, 'cagnotte');

  state.phase = 'action';
  return { cellType: 'free_parking', prize };
}

// ─── Achat / refus ────────────────────────────────────────────────────────────

/**
 * Le joueur achète la propriété sur laquelle il est.
 */
export function confirmBuy(state) {
  const player = currentPlayer(state);
  buyProperty(state, player.id, player.position);
  state.phase = 'action';
}

/**
 * Le joueur refuse l'achat → enchère obligatoire.
 */
export function refuseBuy(state) {
  const player = currentPlayer(state);
  startAuction(state, player.position);
  state.phase = 'auction';
}

// ─── Fin de tour ──────────────────────────────────────────────────────────────

/**
 * Termine le tour du joueur actif.
 * - Décrémente les prêts
 * - Passe au joueur suivant
 * - Incrémente le numéro de tour global si on a fait le tour complet
 */
export function endTurn(state) {
  if (state.phase === 'debt') throw new Error('Résoudre la dette avant de terminer le tour');

  const player = currentPlayer(state);

  // Décrémenter les prêts
  tickLoans(state, player.id);

  // Rejouer si double (et pas en Relégation, pas de 3 doubles consécutifs)
  if (state.lastDice?.isDouble && !player.inJail && player.consecutiveDoubles > 0 && player.consecutiveDoubles < CONFIG.MAX_DOUBLES_IN_ROW) {
    addEntry(state.log, state.turnNumber, `${player.name} rejoue (double).`, 'dice');
    state.phase = 'roll';
    state.lastDice = null;
    return;
  }

  player.consecutiveDoubles = 0;

  // Passer au joueur suivant (en sautant les éliminés)
  let nextIdx = (state.currentPlayerIndex + 1) % state.players.length;
  while (!state.players[nextIdx].isActive) {
    nextIdx = (nextIdx + 1) % state.players.length;
  }

  if (nextIdx <= state.currentPlayerIndex) {
    // On a fait le tour complet
    state.turnNumber++;
  }

  state.currentPlayerIndex = nextIdx;
  state.phase = 'roll';
  state.lastDice = null;

  // Vérifier fin de partie
  checkEndGame(state);
}
