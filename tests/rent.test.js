import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createState, getPropertyState } from '../js/engine/state.js';
import { calculateRent } from '../js/engine/rent.js';

const PLAYERS = [
  { name: 'Alice', color: 'red' },
  { name: 'Bob', color: 'blue' },
];

function makeState() {
  return createState(PLAYERS);
}

function own(state, playerId, propertyId) {
  const prop = getPropertyState(state, propertyId);
  prop.ownerId = playerId;
}

describe('Loyers clubs', () => {
  test('loyer nu', () => {
    const s = makeState();
    own(s, 0, 1); // Al Nassr
    assert.equal(calculateRent(s, 1, 0), 2);
  });

  test('loyer nu doublé si groupe complet sans construction ni hypothèque', () => {
    const s = makeState();
    // Saudi Pro League : 1 (Al Nassr) + 3 (Al Hilal)
    own(s, 0, 1);
    own(s, 0, 3);
    assert.equal(calculateRent(s, 1, 0), 4);  // 2 × 2
    assert.equal(calculateRent(s, 3, 0), 8);  // 4 × 2
  });

  test('pas de doublement si une propriété du groupe est hypothéquée', () => {
    const s = makeState();
    own(s, 0, 1);
    own(s, 0, 3);
    getPropertyState(s, 3).mortgaged = true;
    assert.equal(calculateRent(s, 1, 0), 2); // pas doublé
  });

  test('pas de doublement si une construction existe sur le club visité', () => {
    const s = makeState();
    own(s, 0, 1);
    own(s, 0, 3);
    getPropertyState(s, 1).buildings = 1; // construction sur Al Nassr lui-même
    // 1 CE → loyer de 10, pas de doublement (on n'est pas à 0 CE)
    assert.equal(calculateRent(s, 1, 0), 10);
  });

  test('loyers CE (1 à 4) et SNG', () => {
    const s = makeState();
    own(s, 0, 1);
    const prop = getPropertyState(s, 1);
    const expected = [2, 10, 30, 90, 160, 250];
    for (let b = 0; b <= 5; b++) {
      prop.buildings = b;
      assert.equal(calculateRent(s, 1, 0), expected[b], `buildings=${b}`);
    }
  });

  test('pas de loyer si hypothéquée', () => {
    const s = makeState();
    own(s, 0, 1);
    getPropertyState(s, 1).mortgaged = true;
    assert.equal(calculateRent(s, 1, 0), 0);
  });

  test('pas de loyer si pas de propriétaire', () => {
    const s = makeState();
    assert.equal(calculateRent(s, 1, 0), 0);
  });
});

describe('Loyers stades', () => {
  // Stades : 5 (Bernabéu), 15 (Wembley), 25 (San Siro), 35 (Parc des Princes)
  test('1 stade → 25', () => {
    const s = makeState();
    own(s, 0, 5);
    assert.equal(calculateRent(s, 5, 0), 25);
  });

  test('2 stades → 50', () => {
    const s = makeState();
    own(s, 0, 5);
    own(s, 0, 15);
    assert.equal(calculateRent(s, 5, 0), 50);
  });

  test('3 stades → 100', () => {
    const s = makeState();
    own(s, 0, 5);
    own(s, 0, 15);
    own(s, 0, 25);
    assert.equal(calculateRent(s, 5, 0), 100);
  });

  test('4 stades → 200', () => {
    const s = makeState();
    own(s, 0, 5);
    own(s, 0, 15);
    own(s, 0, 25);
    own(s, 0, 35);
    assert.equal(calculateRent(s, 5, 0), 200);
  });

  test('carte M5 : loyer × 2', () => {
    const s = makeState();
    own(s, 0, 5);
    own(s, 0, 15);
    assert.equal(calculateRent(s, 5, 0, { doubleRent: true }), 100); // 50 × 2
  });
});

describe('Loyers équipementiers', () => {
  // 12 (Nike), 28 (Adidas)
  test('1 équipementier : dés × 4', () => {
    const s = makeState();
    own(s, 0, 12);
    assert.equal(calculateRent(s, 12, 7), 28); // 7 × 4
  });

  test('2 équipementiers : dés × 10', () => {
    const s = makeState();
    own(s, 0, 12);
    own(s, 0, 28);
    assert.equal(calculateRent(s, 12, 7), 70); // 7 × 10
  });

  test('carte M7 : force × 10 quel que soit le nb possédé', () => {
    const s = makeState();
    own(s, 0, 12); // seul équipementier
    assert.equal(calculateRent(s, 12, 8, { forceMultiplier: 10 }), 80); // 8 × 10
  });
});
