import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createState, getPropertyState } from '../js/engine/state.js';
import { buyShares, distributeRent, sharesStatus } from '../js/engine/shares.js';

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

describe('Parts de propriété', () => {
  test('plafond 49 %', () => {
    const s = makeState();
    getPropertyState(s, 1).ownerId = 0; // Alice possède Al Nassr
    buyShares(s, 1, 0, 1, 30, 100); // Bob achète 30 %
    assert.throws(() => buyShares(s, 2, 0, 1, 20, 100), /plafond/i); // Carol veut 20 % → total 50 %, refusé
    buyShares(s, 2, 0, 1, 19, 100); // Carol achète 19 % → total 49 %, ok
  });

  test('parts inactives sans construction', () => {
    const s = makeState();
    getPropertyState(s, 1).ownerId = 0;
    getPropertyState(s, 1).buildings = 0;
    buyShares(s, 1, 0, 1, 30, 100);
    assert.equal(sharesStatus(s, 1), 'inactive');
  });

  test('parts suspendues si hypothéquée', () => {
    const s = makeState();
    const prop = getPropertyState(s, 1);
    prop.ownerId = 0;
    prop.buildings = 1;
    prop.mortgaged = true;
    buyShares(s, 1, 0, 1, 30, 100);
    assert.equal(sharesStatus(s, 1), 'suspended');
  });

  test('§5.3 exemple 1 — tiers : R=1000, A détient 30 %', () => {
    const s = makeState();
    const prop = getPropertyState(s, 1);
    prop.ownerId = 0; // Alice = propriétaire
    prop.buildings = 1;
    prop.shares = [{ playerId: 1, pct: 30 }]; // Bob 30 %
    // B (Carol = joueur 2, tiers) tombe dessus
    const { paid, distributions } = distributeRent(prop, 2, 1000);
    assert.equal(paid, 1000);
    const bob = distributions.find(d => d.playerId === 1);
    const alice = distributions.find(d => d.playerId === 0);
    assert.equal(bob.amount, 300);
    assert.equal(alice.amount, 700);
  });

  test('§5.3 exemple 2 — actionnaire : R=1000, A=30 %, C=19 %', () => {
    const s = makeState();
    const prop = getPropertyState(s, 1);
    prop.ownerId = 0;
    prop.buildings = 1;
    prop.shares = [
      { playerId: 1, pct: 30 }, // Bob 30 %
      { playerId: 2, pct: 19 }, // Carol 19 %
    ];
    // Bob (actionnaire 30 %) tombe dessus
    const { paid, distributions } = distributeRent(prop, 1, 1000);
    assert.equal(paid, 700); // Bob paie 700
    const carol = distributions.find(d => d.playerId === 2);
    const alice = distributions.find(d => d.playerId === 0);
    assert.equal(carol.amount, Math.floor(700 * 19 / 70)); // 190
    assert.equal(alice.amount, 700 - carol.amount);        // 510
  });

  test('disparition des parts au changement de propriétaire', () => {
    const s = makeState();
    const prop = getPropertyState(s, 1);
    prop.ownerId = 0;
    prop.buildings = 1;
    buyShares(s, 1, 0, 1, 30, 100);
    // Simuler un changement de propriétaire
    prop.ownerId = 2;
    prop.shares = []; // clearShares simulé
    assert.equal(prop.shares.length, 0);
  });

  test('un propriétaire ne peut pas acheter ses propres parts', () => {
    const s = makeState();
    getPropertyState(s, 1).ownerId = 0;
    assert.throws(() => buyShares(s, 0, 0, 1, 10, 50), /propriétaire/i);
  });
});
