import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createState, getPropertyState } from '../js/engine/state.js';
import { executeCard } from '../js/engine/cards.js';
import { MERCATO_CARDS, FIFA_CARDS } from '../js/data/cards.js';
import { CONFIG } from '../js/data/config.js';

const PLAYERS = [
  { name: 'Alice', color: 'red' },
  { name: 'Bob', color: 'blue' },
  { name: 'Carol', color: 'green' },
];

function makeState() {
  const s = createState(PLAYERS);
  s.players.forEach(p => p.money = 5000);
  return s;
}

const byId = (cards, id) => cards.find(c => c.id === id);

describe('Cartes Mercato', () => {
  test('M1 — aller case 0, toucher 200', () => {
    const s = makeState();
    s.players[0].position = 10;
    executeCard(s, byId(MERCATO_CARDS, 'M1'), 0);
    assert.equal(s.players[0].position, 0);
    assert.equal(s.players[0].money, 5000 + CONFIG.GO_MONEY);
  });

  test('M8 — prime 50', () => {
    const s = makeState();
    executeCard(s, byId(MERCATO_CARDS, 'M8'), 0);
    assert.equal(s.players[0].money, 5050);
  });

  test('M9 — carte conservée', () => {
    const s = makeState();
    executeCard(s, byId(MERCATO_CARDS, 'M9'), 0);
    assert.ok(s.players[0].getOutOfJailCards.includes('M9'));
  });

  test('M11 — aller en Relégation', () => {
    const s = makeState();
    executeCard(s, byId(MERCATO_CARDS, 'M11'), 0);
    assert.equal(s.players[0].inJail, true);
    assert.equal(s.players[0].position, CONFIG.JAIL_POSITION);
  });

  test('M12 — réparations 25/CE + 100/SNG', () => {
    const s = makeState();
    getPropertyState(s, 1).ownerId = 0;
    getPropertyState(s, 1).buildings = 2; // 2 CE
    getPropertyState(s, 39).ownerId = 0;
    getPropertyState(s, 39).buildings = 5; // 1 SNG
    const before = s.players[0].money;
    executeCard(s, byId(MERCATO_CARDS, 'M12'), 0);
    assert.equal(s.players[0].money, before - (2 * 25 + 100));
    assert.equal(s.cagnotte, 2 * 25 + 100);
  });

  test('M13 — amende 15 → cagnotte', () => {
    const s = makeState();
    const before = s.cagnotte;
    executeCard(s, byId(MERCATO_CARDS, 'M13'), 0);
    assert.equal(s.players[0].money, 5000 - 15);
    assert.equal(s.cagnotte, before + 15);
  });

  test('M15 — élu président : verse 50 à chaque joueur', () => {
    const s = makeState();
    executeCard(s, byId(MERCATO_CARDS, 'M15'), 0);
    assert.equal(s.players[0].money, 5000 - 50 * 2); // 2 autres joueurs
    assert.equal(s.players[1].money, 5050);
    assert.equal(s.players[2].money, 5050);
  });

  test('M16 — vente talent +150', () => {
    const s = makeState();
    executeCard(s, byId(MERCATO_CARDS, 'M16'), 0);
    assert.equal(s.players[0].money, 5150);
  });

  test('M10 — reculer 3 cases', () => {
    const s = makeState();
    s.players[0].position = 10;
    executeCard(s, byId(MERCATO_CARDS, 'M10'), 0);
    assert.equal(s.players[0].position, 7);
  });
});

describe('Cartes FIFA', () => {
  test('F2 — recevoir 200', () => {
    const s = makeState();
    executeCard(s, byId(FIFA_CARDS, 'F2'), 0);
    assert.equal(s.players[0].money, 5200);
  });

  test('F3 — payer 50 → cagnotte', () => {
    const s = makeState();
    executeCard(s, byId(FIFA_CARDS, 'F3'), 0);
    assert.equal(s.players[0].money, 4950);
    assert.equal(s.cagnotte, 50);
  });

  test('F5 — carte conservée', () => {
    const s = makeState();
    executeCard(s, byId(FIFA_CARDS, 'F5'), 0);
    assert.ok(s.players[0].getOutOfJailCards.includes('F5'));
  });

  test('F6 — aller en Relégation', () => {
    const s = makeState();
    executeCard(s, byId(FIFA_CARDS, 'F6'), 0);
    assert.equal(s.players[0].inJail, true);
  });

  test('F9 — jubilé : recevoir 10 de chaque joueur', () => {
    const s = makeState();
    executeCard(s, byId(FIFA_CARDS, 'F9'), 0);
    assert.equal(s.players[0].money, 5000 + 10 * 2);
    assert.equal(s.players[1].money, 5000 - 10);
    assert.equal(s.players[2].money, 5000 - 10);
  });

  test('F14 — audit 40/CE + 115/SNG', () => {
    const s = makeState();
    getPropertyState(s, 1).ownerId = 0;
    getPropertyState(s, 1).buildings = 3;
    const before = s.players[0].money;
    executeCard(s, byId(FIFA_CARDS, 'F14'), 0);
    assert.equal(s.players[0].money, before - 3 * 40);
  });
});
