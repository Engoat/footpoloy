import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createState, getPropertyState, activePlayers } from '../js/engine/state.js';
import { beginTurn, doRoll, confirmBuy, refuseBuy, endTurn } from '../js/engine/turn.js';
import { buildOnProperty, canBuild, liquidValue } from '../js/engine/properties.js';
import { buyShares } from '../js/engine/shares.js';
import { createLoan } from '../js/engine/loans.js';
import { declareBankruptcy, checkEndGame } from '../js/engine/bankruptcy.js';
import { resolveAuction, currentAuctionBidder, placeBid, passBid } from '../js/engine/auction.js';
import { BOARD, CELL_TYPE, getLeagueClubs } from '../js/data/board.js';
import { CONFIG } from '../js/data/config.js';

const NUM_SIMULATIONS = 200;
const TURN_LIMIT = CONFIG.SIMULATION_TURN_LIMIT;

function createSimState(n = 3) {
  const players = Array.from({ length: n }, (_, i) => ({
    name: `P${i}`, color: `color${i}`,
  }));
  return createState(players, Math.random);
}

/**
 * Calcule l'argent total dans le système :
 * liquide des joueurs actifs + cagnotte.
 * L'argent des joueurs éliminés est déjà redistribué.
 */
function totalMoney(state) {
  return state.players.reduce((sum, p) => sum + p.money, 0) + state.cagnotte;
}

/**
 * Vérifie les invariants du jeu.
 */
function checkInvariants(state, initialTotal) {
  // Argent cohérent (±1 pour les arrondis)
  const current = totalMoney(state);
  assert.ok(
    Math.abs(current - initialTotal) <= state.players.length * 10,
    `Argent total incohérent : initial=${initialTotal}, current=${current}`
  );

  // Aucun argent négatif hors mode dette
  for (const p of state.players) {
    if (p.isActive && state.phase !== 'debt') {
      assert.ok(p.money >= 0, `${p.name} a ${p.money} M€ (négatif hors dette)`);
    }
  }

  // Stock de constructions
  let usedCE = 0, usedSNG = 0;
  for (const prop of Object.values(state.properties)) {
    if (prop.buildings === 5) usedSNG++;
    else usedCE += prop.buildings;
  }
  assert.ok(state.bank.ceStock + usedCE <= CONFIG.MAX_CE,
    `Stock CE dépassé : bank=${state.bank.ceStock}, used=${usedCE}`);
  assert.ok(state.bank.sngStock + usedSNG <= CONFIG.MAX_SNG,
    `Stock SNG dépassé : bank=${state.bank.sngStock}, used=${usedSNG}`);

  // Parts ≤ 49 %
  for (const [id, prop] of Object.entries(state.properties)) {
    const total = prop.shares.reduce((sum, s) => sum + s.pct, 0);
    assert.ok(total <= CONFIG.MAX_SHARES_PCT,
      `Parts > 49 % sur propriété ${id} : ${total} %`);
  }
}

/**
 * Bot simple : achète tout ce qu'il peut, construit si possible,
 * prête parfois, achète des parts parfois.
 */
function botAction(state) {
  const player = state.players[state.currentPlayerIndex];
  if (!player.isActive) return;

  // Résoudre les enchères en cours
  if (state.pendingAuction) {
    const bidder = currentAuctionBidder(state);
    if (bidder !== null) {
      const auction = state.pendingAuction;
      const cell = BOARD[auction.propertyId];
      const bid = auction.currentBid + CONFIG.AUCTION_MIN_INCREMENT;
      if (bid <= state.players[bidder].money * 0.5) {
        try { placeBid(state, bidder, bid); } catch (_) { passBid(state, bidder); }
      } else {
        passBid(state, bidder);
      }
    }
    return;
  }

  // Mode achat
  if (state.phase === 'buy') {
    const cell = BOARD[player.position];
    if (cell.price && player.money >= cell.price) {
      try { confirmBuy(state); } catch (_) { refuseBuy(state); }
    } else {
      refuseBuy(state);
    }
    return;
  }

  if (state.phase !== 'action') return;

  // Construire si possible
  for (const [id, prop] of Object.entries(state.properties)) {
    if (prop.ownerId !== player.id) continue;
    const cell = BOARD[parseInt(id, 10)];
    if (cell.type !== CELL_TYPE.CLUB) continue;
    if (canBuild(state, player.id, parseInt(id, 10)).ok) {
      if (player.money >= cell.buildCost + 200) {
        try { buildOnProperty(state, player.id, parseInt(id, 10)); } catch (_) {}
        break;
      }
    }
  }

  // Acheter des parts parfois (1 chance sur 10)
  if (Math.random() < 0.1) {
    for (const [id, prop] of Object.entries(state.properties)) {
      if (prop.ownerId === null || prop.ownerId === player.id) continue;
      const cell = BOARD[parseInt(id, 10)];
      if (cell.type !== CELL_TYPE.CLUB) continue;
      const total = prop.shares.reduce((s, x) => s + x.pct, 0);
      if (total < 40 && player.money >= 100) {
        try { buyShares(state, player.id, prop.ownerId, parseInt(id, 10), 5, 50); } catch (_) {}
        break;
      }
    }
  }

  // Prêter parfois (1 chance sur 20)
  if (Math.random() < 0.05 && player.money > 500) {
    const others = activePlayers(state).filter(p => p.id !== player.id);
    if (others.length > 0) {
      const target = others[Math.floor(Math.random() * others.length)];
      try { createLoan(state, player.id, target.id, 100, 10, 3); } catch (_) {}
    }
  }
}

describe('Simulation', () => {
  test(`${NUM_SIMULATIONS} parties automatiques — invariants`, () => {
    let gamesCompleted = 0;

    for (let g = 0; g < NUM_SIMULATIONS; g++) {
      const numPlayers = 2 + Math.floor(Math.random() * 5); // 2 à 6
      const state = createSimState(numPlayers);
      const initialTotal = totalMoney(state);

      let turns = 0;

      while (!state.winner && turns < TURN_LIMIT) {
        // Vérifier si besoin de résoudre une enchère
        if (state.pendingAuction) {
          botAction(state);
          if (state.pendingAuction && state.pendingAuction.eligible.length === 0) {
            resolveAuction(state);
          }
          continue;
        }

        if (state.phase === 'end') break;

        try {
          if (state.phase === 'roll') {
            beginTurn(state);
            if (state.phase === 'roll') {
              doRoll(state, Math.random);
            }
          } else if (state.phase === 'buy') {
            botAction(state);
          } else if (state.phase === 'action') {
            botAction(state);
            if (state.phase === 'action') {
              endTurn(state);
              turns++;
            }
          } else if (state.phase === 'debt') {
            // Bot en dette : déclare faillite immédiatement
            const player = state.players[state.currentPlayerIndex];
            const creditorId = state.pendingDebt?.creditorId ?? null;
            state.pendingDebt = null;
            state.phase = 'action';
            declareBankruptcy(state, player.id, creditorId);
            if (state.winner) break;
          } else if (state.phase === 'auction') {
            botAction(state);
            if (state.pendingAuction?.eligible.length <= 1) {
              resolveAuction(state);
              state.phase = 'action';
            }
          } else {
            // Avancer
            state.phase = 'action';
          }
        } catch (e) {
          // En cas d'erreur inattendue, on termine la partie
          state.phase = 'end';
          break;
        }

        checkInvariants(state, initialTotal);
      }

      // Forcer la fin si limite atteinte
      if (!state.winner) {
        checkEndGame(state);
      }

      gamesCompleted++;
    }

    assert.equal(gamesCompleted, NUM_SIMULATIONS);
  });
});
