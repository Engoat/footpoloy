// state.js — création et sérialisation de l'état complet du jeu

import { CONFIG } from '../data/config.js';
import { createDecks } from '../data/cards.js';
import { createLog } from './log.js';

/**
 * Crée l'état initial de la partie.
 * @param {Array<{name: string, color: string}>} playerDefs
 * @param {function} [rng]
 * @returns {object} state
 */
export function createState(playerDefs, rng = Math.random) {
  if (playerDefs.length < CONFIG.MIN_PLAYERS || playerDefs.length > CONFIG.MAX_PLAYERS) {
    throw new Error(`Nombre de joueurs invalide : ${playerDefs.length}`);
  }

  const players = playerDefs.map((def, i) => ({
    id: i,
    name: def.name,
    color: def.color,
    money: CONFIG.STARTING_MONEY,
    position: 0,
    isActive: true,       // false = éliminé
    inJail: false,
    jailTurns: 0,         // nb de tours passés en Relégation
    consecutiveDoubles: 0,
    getOutOfJailCards: [], // cartes Remontée directe conservées (id de carte)
    loans: {
      given: [],          // prêts accordés
      received: [],       // prêts reçus
    },
    stats: {
      maxMoney: CONFIG.STARTING_MONEY,
      totalRentCollected: 0,
      propertiesOwned: 0,
    },
  }));

  // Propriétés : map propertyId → PropertyState
  const properties = {};

  // Stock de constructions
  const bank = {
    ceStock: CONFIG.MAX_CE,
    sngStock: CONFIG.MAX_SNG,
    money: Infinity, // la banque a des fonds illimités
  };

  const decks = createDecks(rng);

  return {
    players,
    properties,   // propertyId → { ownerId, buildings, mortgaged, shares }
    bank,
    decks,        // { mercato: [...], fifa: [...] }
    cagnotte: 0,
    currentPlayerIndex: 0,
    turnNumber: 1,
    phase: 'setup', // setup | roll | resolve | action | end
    lastDice: null, // { die1, die2, total, isDouble }
    pendingAuction: null,
    pendingDebt: null,
    log: createLog(),
    winner: null,
  };
}

/**
 * Retourne l'état d'une propriété (crée une entrée vierge si absente).
 */
export function getPropertyState(state, propertyId) {
  if (!state.properties[propertyId]) {
    state.properties[propertyId] = {
      ownerId: null,
      buildings: 0,   // 0–4 = CE, 5 = SNG
      mortgaged: false,
      shares: [],     // [{ playerId, pct }]
    };
  }
  return state.properties[propertyId];
}

/**
 * Retourne le joueur actif courant.
 */
export function currentPlayer(state) {
  return state.players[state.currentPlayerIndex];
}

/**
 * Retourne tous les joueurs encore actifs.
 */
export function activePlayers(state) {
  return state.players.filter(p => p.isActive);
}

/**
 * Sérialise l'état en JSON (les Infinity sont gérés).
 */
export function serializeState(state) {
  return JSON.stringify(state, (key, value) => {
    if (value === Infinity) return '__Infinity__';
    return value;
  });
}

/**
 * Désérialise l'état depuis JSON.
 */
export function deserializeState(json) {
  return JSON.parse(json, (key, value) => {
    if (value === '__Infinity__') return Infinity;
    return value;
  });
}
