// rent.js — calcul des loyers (pur, sans DOM)

import { BOARD, CELL_TYPE, getLeagueClubs } from '../data/board.js';
import { CONFIG } from '../data/config.js';
import { getPropertyState } from './state.js';

/**
 * Calcule le loyer dû sur une case.
 * @param {object} state
 * @param {number} propertyId
 * @param {number} diceTotal - total des dés (nécessaire pour les équipementiers)
 * @param {object} [options]
 * @param {boolean} [options.doubleRent] - carte M5/M6 : loyer stade × 2
 * @param {number}  [options.forceMultiplier] - carte M7 : loyer = dés × forceMultiplier
 * @returns {number} loyer (0 si pas de loyer)
 */
export function calculateRent(state, propertyId, diceTotal, options = {}) {
  const cell = BOARD[propertyId];
  const prop = getPropertyState(state, propertyId);

  // Pas de loyer si pas de propriétaire ou hypothéquée
  if (prop.ownerId === null || prop.mortgaged) return 0;

  if (cell.type === CELL_TYPE.CLUB) {
    return calculateClubRent(state, propertyId, cell, prop);
  }

  if (cell.type === CELL_TYPE.STADIUM) {
    return calculateStadiumRent(state, prop, options);
  }

  if (cell.type === CELL_TYPE.EQUIPMENTIER) {
    return calculateEquipmentierRent(state, prop, diceTotal, options);
  }

  return 0;
}

/**
 * Loyer d'un club selon ses constructions.
 * Loyer nu doublé si le propriétaire possède tout le championnat,
 * aucune propriété du groupe hypothéquée et aucune construction sur ce club.
 */
function calculateClubRent(state, propertyId, cell, prop) {
  const buildings = prop.buildings; // 0=nu, 1-4=CE, 5=SNG
  const rentIndex = buildings === 5 ? 5 : buildings; // 5 → indice SNG
  let rent = cell.rents[rentIndex];

  // Doublement du loyer nu si monopole sans construction
  if (buildings === 0 && ownsFullLeague(state, prop.ownerId, cell.league)) {
    // Vérifier qu'aucun club du groupe n'est hypothéqué
    const clubs = getLeagueClubs(cell.league);
    const anyMortgaged = clubs.some(c => {
      const ps = getPropertyState(state, c.id);
      return ps.mortgaged;
    });
    if (!anyMortgaged) {
      rent *= 2;
    }
  }

  return rent;
}

/**
 * Vérifie si un joueur possède tous les clubs d'un championnat.
 */
export function ownsFullLeague(state, playerId, league) {
  const clubs = getLeagueClubs(league);
  return clubs.every(c => {
    const ps = getPropertyState(state, c.id);
    return ps.ownerId === playerId;
  });
}

/**
 * Loyer d'un stade : dépend du nombre de stades possédés.
 */
function calculateStadiumRent(state, prop, options) {
  const stadiumIds = BOARD
    .filter(c => c.type === CELL_TYPE.STADIUM)
    .map(c => c.id);

  const ownedCount = stadiumIds.filter(id => {
    const ps = getPropertyState(state, id);
    return ps.ownerId === prop.ownerId;
  }).length;

  const table = [0, 25, 50, 100, 200];
  const base = table[Math.min(ownedCount, 4)];
  return options.doubleRent ? base * 2 : base;
}

/**
 * Loyer d'un équipementier : dés × 4 (1 seul) ou dés × 10 (les deux).
 * Si forceMultiplier est fourni (carte M7), on utilise ce multiplicateur quel que soit le nb possédé.
 */
function calculateEquipmentierRent(state, prop, diceTotal, options) {
  if (options.forceMultiplier !== undefined) {
    return diceTotal * options.forceMultiplier;
  }

  const equipIds = BOARD
    .filter(c => c.type === CELL_TYPE.EQUIPMENTIER)
    .map(c => c.id);

  const ownedCount = equipIds.filter(id => {
    const ps = getPropertyState(state, id);
    return ps.ownerId === prop.ownerId;
  }).length;

  const multiplier = ownedCount >= 2 ? 10 : 4;
  return diceTotal * multiplier;
}
