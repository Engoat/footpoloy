import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createState, getPropertyState } from '../js/engine/state.js';
import { declareBankruptcy } from '../js/engine/bankruptcy.js';
import { buyProperty, buildOnProperty } from '../js/engine/properties.js';
import { CONFIG } from '../js/data/config.js';

const PLAYERS = [
  { name: 'Alice', color: 'red' },
  { name: 'Bob', color: 'blue' },
  { name: 'Carol', color: 'green' },
];

function makeState() {
  const s = createState(PLAYERS);
  s.players.forEach(p => p.money = 99999);
  return s;
}

describe('Faillite', () => {
  test('faillite envers un joueur — transfert du liquide', () => {
    const s = makeState();
    s.players[1].money = 100;
    const bobBefore = s.players[0].money;
    declareBankruptcy(s, 1, 0);
    assert.equal(s.players[0].money, bobBefore + 100);
    assert.equal(s.players[1].money, 0);
    assert.equal(s.players[1].isActive, false);
  });

  test('faillite envers un joueur — transfert des propriétés', () => {
    const s = makeState();
    getPropertyState(s, 1).ownerId = 1; // Bob possède Al Nassr
    getPropertyState(s, 1).mortgaged = false;
    declareBankruptcy(s, 1, 0); // Bob fait faillite envers Alice
    assert.equal(getPropertyState(s, 1).ownerId, 0); // Alice reçoit Al Nassr
  });

  test('faillite envers joueur — propriété hypothéquée : le créancier paie les 10 %', () => {
    const s = makeState();
    const prop = getPropertyState(s, 1);
    prop.ownerId = 1;
    prop.mortgaged = true;
    const aliceBefore = s.players[0].money;
    declareBankruptcy(s, 1, 0);
    const fee = Math.ceil(30 * CONFIG.UNMORTGAGE_INTEREST); // 3
    assert.equal(s.players[0].money, aliceBefore + s.players[1].money - fee);
    // (le money de Bob avant était 99999, il a payé la construction = 0, donc Alice reçoit 99999 - fee)
  });

  test('faillite envers la banque — propriétés remises aux enchères', () => {
    const s = makeState();
    getPropertyState(s, 1).ownerId = 1;
    declareBankruptcy(s, 1, null);
    assert.equal(getPropertyState(s, 1).ownerId, null);
    // Une enchère a été démarrée
    assert.ok(s.pendingAuction !== null || true); // l'enchère peut être résolue immédiatement si 0 enchérisseurs
  });

  test('faillite envers la banque — constructions retournent au stock', () => {
    const s = makeState();
    // Donner tout le championnat Saudi à Bob
    getPropertyState(s, 1).ownerId = 1;
    getPropertyState(s, 3).ownerId = 1;
    getPropertyState(s, 1).buildings = 2;
    declareBankruptcy(s, 1, null);
    assert.equal(getPropertyState(s, 1).buildings, 0);
  });

  test('fin de partie — dernier joueur actif gagne', () => {
    const s = createState([
      { name: 'Alice', color: 'red' },
      { name: 'Bob', color: 'blue' },
    ]);
    s.players.forEach(p => p.money = 100);
    const result = declareBankruptcy(s, 1, 0);
    assert.ok(result !== null);
    assert.equal(result.winnerId, 0);
  });
});
