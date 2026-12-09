import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../js/engine/state.js';
import { sendToRelegation, tryEscapeByDouble, escapeByPayment, escapeByCard } from '../js/engine/relegation.js';
import { CONFIG } from '../js/data/config.js';

const PLAYERS = [
  { name: 'Alice', color: 'red' },
  { name: 'Bob', color: 'blue' },
];

function makeState() {
  const s = createState(PLAYERS);
  s.players.forEach(p => p.money = 1000);
  return s;
}

describe('Relégation', () => {
  test('envoi en Relégation', () => {
    const s = makeState();
    sendToRelegation(s, 0);
    assert.equal(s.players[0].position, CONFIG.JAIL_POSITION);
    assert.equal(s.players[0].inJail, true);
    assert.equal(s.players[0].jailTurns, 0);
  });

  test('sortie par double', () => {
    const s = makeState();
    sendToRelegation(s, 0);
    const escaped = tryEscapeByDouble(s, 0, { isDouble: true, total: 8 });
    assert.equal(escaped, true);
    assert.equal(s.players[0].inJail, false);
    assert.equal(s.players[0].position, CONFIG.JAIL_POSITION + 8);
    // Après sortie par double, consecutiveDoubles remis à 0 (on ne rejoue pas)
    assert.equal(s.players[0].consecutiveDoubles, 0);
  });

  test('pas de sortie sans double, compteur monte', () => {
    const s = makeState();
    sendToRelegation(s, 0);
    tryEscapeByDouble(s, 0, { isDouble: false, total: 5 });
    assert.equal(s.players[0].inJail, true);
    assert.equal(s.players[0].jailTurns, 1);
  });

  test('sortie forcée au 3e tour', () => {
    const s = makeState();
    sendToRelegation(s, 0);
    tryEscapeByDouble(s, 0, { isDouble: false, total: 5 });
    tryEscapeByDouble(s, 0, { isDouble: false, total: 5 });
    // 3e tour → sortie forcée
    tryEscapeByDouble(s, 0, { isDouble: false, total: 6 });
    assert.equal(s.players[0].inJail, false);
    assert.equal(s.players[0].money, 1000 - CONFIG.JAIL_FINE);
  });

  test('sortie par paiement de 50', () => {
    const s = makeState();
    sendToRelegation(s, 0);
    const before = s.players[0].money;
    escapeByPayment(s, 0);
    assert.equal(s.players[0].inJail, false);
    assert.equal(s.players[0].money, before - CONFIG.JAIL_FINE);
    assert.equal(s.cagnotte, CONFIG.JAIL_FINE);
  });

  test('sortie par carte Remontée directe', () => {
    const s = makeState();
    sendToRelegation(s, 0);
    s.players[0].getOutOfJailCards.push('M9');
    // Ajouter la carte au deck pour qu'elle puisse être retournée
    s.decks.mercato.push({ id: 'M9', keepable: true });
    escapeByCard(s, 0);
    assert.equal(s.players[0].inJail, false);
    assert.equal(s.players[0].getOutOfJailCards.length, 0);
  });

  test('3 doubles consécutifs → Relégation', () => {
    const s = makeState();
    s.players[0].consecutiveDoubles = 2;
    // Le 3e double va déclencher la Relégation dans turn.js
    // On teste juste l'état après sendToRelegation
    s.players[0].consecutiveDoubles++;
    if (s.players[0].consecutiveDoubles >= CONFIG.MAX_DOUBLES_IN_ROW) {
      sendToRelegation(s, 0);
    }
    assert.equal(s.players[0].inJail, true);
  });
});
