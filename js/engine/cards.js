// engine/cards.js — exécution des effets de cartes

import { BOARD, CELL_TYPE, nextStadiumFrom, nextEquipmentierFrom } from '../data/board.js';
import { CARD_EFFECT, CARD_DECK } from '../data/cards.js';
import { CONFIG } from '../data/config.js';
import { getPropertyState, activePlayers } from './state.js';
import { calculateRent } from './rent.js';
import { sendToRelegation } from './relegation.js';
import { addEntry } from './log.js';

/**
 * Pioche une carte du paquet indiqué et la retourne.
 * Les cartes conservables restent dans la main du joueur.
 */
export function drawCard(state, deck) {
  const pile = deck === CARD_DECK.MERCATO ? state.decks.mercato : state.decks.fifa;
  if (pile.length === 0) throw new Error('Paquet vide');
  const card = pile.shift();
  if (!card.keepable) {
    pile.push(card); // remet sous le paquet
  }
  return card;
}

/**
 * Exécute l'effet d'une carte pour un joueur.
 * @returns {object} résultat de l'action { moved, position, rentDue, pendingPurchase }
 */
export function executeCard(state, card, playerId, diceRoll) {
  const player = state.players[playerId];
  const result = { moved: false, position: player.position, rentDue: 0, pendingPurchase: false };

  switch (card.effect) {
    case CARD_EFFECT.MOVE_TO:
      result.position = _moveToPosition(state, player, card.target, card.collectGo);
      result.moved = true;
      break;

    case CARD_EFFECT.MOVE_RELATIVE:
      result.position = _moveRelative(state, player, card.steps, card.collectGo);
      result.moved = true;
      break;

    case CARD_EFFECT.MOVE_TO_NEAREST_STADIUM: {
      const stadium = nextStadiumFrom(player.position);
      result.position = _moveToPosition(state, player, stadium.id, card.collectGo);
      result.moved = true;
      const prop = getPropertyState(state, stadium.id);
      if (prop.ownerId !== null && prop.ownerId !== playerId) {
        result.rentDue = calculateRent(state, stadium.id, 0, { doubleRent: card.doubleRent });
      } else if (prop.ownerId === null) {
        result.pendingPurchase = true;
      }
      break;
    }

    case CARD_EFFECT.MOVE_TO_NEAREST_EQUIPMENTIER: {
      const equip = nextEquipmentierFrom(player.position);
      result.position = _moveToPosition(state, player, equip.id, card.collectGo);
      result.moved = true;
      const prop = getPropertyState(state, equip.id);
      if (prop.ownerId !== null && prop.ownerId !== playerId) {
        // Force × 10 quel que soit le nb possédé
        const dice = diceRoll || _rollForCard(state);
        result.rentDue = calculateRent(state, equip.id, dice.total, { forceMultiplier: card.forcedMultiplier || 10 });
        result.diceUsed = dice;
      } else if (prop.ownerId === null) {
        result.pendingPurchase = true;
      }
      break;
    }

    case CARD_EFFECT.RECEIVE:
      player.money += card.amount;
      addEntry(state.log, state.turnNumber, `${player.name} reçoit ${card.amount} M€ (carte ${card.id}).`, 'card');
      break;

    case CARD_EFFECT.PAY:
      if (player.money < card.amount) throw new Error(`DEBT:${card.amount}`);
      player.money -= card.amount;
      state.cagnotte += card.amount;
      addEntry(state.log, state.turnNumber, `${player.name} paie ${card.amount} M€ → cagnotte (carte ${card.id}).`, 'card');
      break;

    case CARD_EFFECT.RECEIVE_FROM_PLAYERS: {
      const others = activePlayers(state).filter(p => p.id !== playerId);
      let total = 0;
      for (const other of others) {
        const amt = Math.min(card.amount, other.money); // si un autre n'a pas assez, mode dette géré ailleurs
        other.money -= card.amount; // peut devenir négatif → mode dette
        total += card.amount;
      }
      player.money += total;
      addEntry(state.log, state.turnNumber,
        `${player.name} reçoit ${card.amount} M€ de chaque joueur (carte ${card.id}).`, 'card');
      break;
    }

    case CARD_EFFECT.PAY_TO_PLAYERS: {
      const others = activePlayers(state).filter(p => p.id !== playerId);
      const total = card.amount * others.length;
      if (player.money < total) throw new Error(`DEBT:${total}`);
      player.money -= total;
      for (const other of others) {
        other.money += card.amount;
      }
      addEntry(state.log, state.turnNumber,
        `${player.name} verse ${card.amount} M€ à chaque joueur (carte ${card.id}).`, 'card');
      break;
    }

    case CARD_EFFECT.REPAIRS: {
      let totalCost = 0;
      for (const prop of Object.values(state.properties)) {
        if (prop.ownerId !== playerId) continue;
        if (prop.buildings === 5) totalCost += card.perSNG;
        else totalCost += prop.buildings * card.perCE;
      }
      if (player.money < totalCost) throw new Error(`DEBT:${totalCost}`);
      player.money -= totalCost;
      state.cagnotte += totalCost;
      addEntry(state.log, state.turnNumber,
        `${player.name} paie ${totalCost} M€ de réparations → cagnotte (carte ${card.id}).`, 'card');
      break;
    }

    case CARD_EFFECT.GO_TO_JAIL:
      sendToRelegation(state, playerId);
      result.position = CONFIG.JAIL_POSITION;
      break;

    case CARD_EFFECT.GET_OUT_OF_JAIL:
      // Carte conservable
      player.getOutOfJailCards.push(card.id);
      addEntry(state.log, state.turnNumber,
        `${player.name} reçoit une carte Remontée directe (${card.id}).`, 'card');
      break;
  }

  return result;
}

// ─── Utilitaires internes ──────────────────────────────────────────────────────

function _moveToPosition(state, player, target, collectGo) {
  const oldPos = player.position;
  if (collectGo && target <= oldPos && target !== 0) {
    // Passage par les Droits TV (sauf si on y va directement depuis 0)
    player.money += CONFIG.GO_MONEY;
    addEntry(state.log, state.turnNumber, `${player.name} passe par les Droits TV (+${CONFIG.GO_MONEY} M€).`, 'go');
  } else if (collectGo && target < oldPos) {
    player.money += CONFIG.GO_MONEY;
    addEntry(state.log, state.turnNumber, `${player.name} passe par les Droits TV (+${CONFIG.GO_MONEY} M€).`, 'go');
  }
  if (target === 0 && collectGo) {
    player.money += CONFIG.GO_MONEY;
    addEntry(state.log, state.turnNumber, `${player.name} arrive sur les Droits TV (+${CONFIG.GO_MONEY} M€).`, 'go');
  }
  player.position = target;
  return target;
}

function _moveRelative(state, player, steps, collectGo) {
  const newPos = (player.position + steps + CONFIG.BOARD_SIZE) % CONFIG.BOARD_SIZE;
  if (collectGo && steps > 0 && newPos < player.position) {
    player.money += CONFIG.GO_MONEY;
    addEntry(state.log, state.turnNumber, `${player.name} passe par les Droits TV (+${CONFIG.GO_MONEY} M€).`, 'go');
  }
  player.position = newPos;
  return newPos;
}

function _rollForCard(state) {
  // Lance des dés virtuels pour le calcul du loyer équipementier via carte
  // Utilise un RNG simple (non injectable ici — la carte précise "lance les dés")
  const d1 = Math.floor(Math.random() * 6) + 1;
  const d2 = Math.floor(Math.random() * 6) + 1;
  return { die1: d1, die2: d2, total: d1 + d2 };
}
