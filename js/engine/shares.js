// shares.js — parts de propriété

import { BOARD, CELL_TYPE } from '../data/board.js';
import { CONFIG } from '../data/config.js';
import { getPropertyState } from './state.js';
import { addEntry } from './log.js';

// ─── Achat / vente de parts ───────────────────────────────────────────────────

/**
 * Achète des parts dans un club.
 * @param {object} state
 * @param {number} buyerId  - acheteur
 * @param {number} ownerId  - propriétaire du club
 * @param {number} propertyId
 * @param {number} pct      - pourcentage entier ≥ 1
 * @param {number} price    - prix négocié
 */
export function buyShares(state, buyerId, ownerId, propertyId, pct, price) {
  const cell = BOARD[propertyId];
  if (cell.type !== CELL_TYPE.CLUB) throw new Error('Pas un club');

  const prop = getPropertyState(state, propertyId);
  if (prop.ownerId !== ownerId) throw new Error('Propriétaire incorrect');
  if (buyerId === ownerId) throw new Error('Un propriétaire ne peut pas acheter ses propres parts');

  const totalPct = prop.shares.reduce((sum, s) => sum + s.pct, 0);
  if (totalPct + pct > CONFIG.MAX_SHARES_PCT) {
    throw new Error(`Dépasse le plafond de ${CONFIG.MAX_SHARES_PCT} % pour les actionnaires`);
  }
  if (pct < 1) throw new Error('Pourcentage minimal : 1 %');

  const buyer = state.players[buyerId];
  const owner = state.players[ownerId];
  if (buyer.money < price) throw new Error('Fonds insuffisants');

  buyer.money -= price;
  owner.money += price;

  // Ajouter ou fusionner les parts
  const existing = prop.shares.find(s => s.playerId === buyerId);
  if (existing) {
    existing.pct += pct;
  } else {
    prop.shares.push({ playerId: buyerId, pct });
  }

  addEntry(state.log, state.turnNumber,
    `${buyer.name} achète ${pct} % de ${cell.name} à ${owner.name} pour ${price} M€.`, 'shares');
}

/**
 * Vend des parts.
 * - Si acquéreur === propriétaire : les parts disparaissent.
 * - Sinon : les parts sont transférées à l'acquéreur.
 */
export function sellShares(state, sellerId, acquirerId, propertyId, pct, price) {
  const cell = BOARD[propertyId];
  const prop = getPropertyState(state, propertyId);

  const sellerShare = prop.shares.find(s => s.playerId === sellerId);
  if (!sellerShare || sellerShare.pct < pct) throw new Error('Parts insuffisantes');

  const seller = state.players[sellerId];
  const acquirer = state.players[acquirerId];
  if (acquirer.money < price) throw new Error('Fonds insuffisants');

  acquirer.money -= price;
  seller.money += price;

  // Réduire les parts du vendeur
  sellerShare.pct -= pct;
  if (sellerShare.pct === 0) {
    prop.shares = prop.shares.filter(s => s.playerId !== sellerId);
  }

  // Si l'acquéreur n'est pas le propriétaire, ajouter ses parts
  if (acquirerId !== prop.ownerId) {
    const existing = prop.shares.find(s => s.playerId === acquirerId);
    if (existing) {
      existing.pct += pct;
    } else {
      prop.shares.push({ playerId: acquirerId, pct });
    }
    addEntry(state.log, state.turnNumber,
      `${seller.name} vend ${pct} % de ${cell.name} à ${acquirer.name} pour ${price} M€.`, 'shares');
  } else {
    addEntry(state.log, state.turnNumber,
      `${seller.name} revend ${pct} % de ${cell.name} au propriétaire ${acquirer.name} pour ${price} M€.`, 'shares');
  }
}

/**
 * Supprime toutes les parts d'un club (sans remboursement).
 */
export function clearShares(state, propertyId) {
  const prop = getPropertyState(state, propertyId);
  prop.shares = [];
}

// ─── Répartition du loyer avec parts ─────────────────────────────────────────

/**
 * Statut des parts d'un club.
 * inactive : aucune construction
 * suspended : propriété hypothéquée
 * active : parts actives
 */
export function sharesStatus(state, propertyId) {
  const prop = getPropertyState(state, propertyId);
  if (prop.shares.length === 0) return 'none';
  if (prop.mortgaged) return 'suspended';
  if (prop.buildings === 0) return 'inactive';
  return 'active';
}

/**
 * Calcule la distribution du loyer R entre le payeur, les actionnaires et le propriétaire.
 *
 * @param {object} prop       - état de la propriété
 * @param {number} payerId    - joueur qui tombe sur la case
 * @param {number} R          - loyer brut
 * @returns {object} { paid, distributions: [{ playerId, amount }] }
 *   paid : montant effectivement prélevé au payeur
 *   distributions : à qui verser quoi
 */
export function distributeRent(prop, payerId, R) {
  const status = _sharesStatusFromProp(prop);

  // Parts inactives ou suspendues → loyer entier au propriétaire
  if (status !== 'active' || prop.shares.length === 0) {
    return {
      paid: R,
      distributions: [{ playerId: prop.ownerId, amount: R }],
    };
  }

  const payerShare = prop.shares.find(s => s.playerId === payerId);

  if (!payerShare) {
    // Cas 1 : tiers tombe sur la case
    return _distributeTiers(prop, payerId, R);
  } else {
    // Cas 2 : actionnaire tombe sur la case
    return _distributeActionnaire(prop, payerId, payerShare.pct, R);
  }
}

/**
 * Cas 1 : tiers
 * Chaque actionnaire reçoit floor(R × p / 100), le propriétaire reçoit le reste.
 */
function _distributeTiers(prop, payerId, R) {
  const distributions = [];
  let remaining = R;

  for (const share of prop.shares) {
    const amount = Math.floor(R * share.pct / 100);
    distributions.push({ playerId: share.playerId, amount });
    remaining -= amount;
  }

  distributions.push({ playerId: prop.ownerId, amount: remaining });

  return { paid: R, distributions };
}

/**
 * Cas 2 : actionnaire p tombe sur la case
 * Il paie R − floor(R × p / 100).
 * Les autres actionnaires (q) reçoivent floor(montant × q / (100 − p)).
 * Le propriétaire reçoit le reste.
 */
function _distributeActionnaire(prop, payerId, p, R) {
  const payerReceives = Math.floor(R * p / 100);
  const paid = R - payerReceives;
  const denominator = 100 - p;

  const distributions = [];
  let remaining = paid;

  const otherShares = prop.shares.filter(s => s.playerId !== payerId);
  for (const share of otherShares) {
    const amount = Math.floor(paid * share.pct / denominator);
    distributions.push({ playerId: share.playerId, amount });
    remaining -= amount;
  }

  distributions.push({ playerId: prop.ownerId, amount: remaining });

  return { paid, distributions };
}

function _sharesStatusFromProp(prop) {
  if (prop.mortgaged) return 'suspended';
  if (prop.buildings === 0) return 'inactive';
  return 'active';
}
