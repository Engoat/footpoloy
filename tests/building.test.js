import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createState, getPropertyState } from '../js/engine/state.js';
import { canBuild, buildOnProperty, sellBuilding } from '../js/engine/properties.js';
import { CONFIG } from '../js/data/config.js';

const PLAYERS = [
  { name: 'Alice', color: 'red' },
  { name: 'Bob', color: 'blue' },
];

function makeState() {
  const s = createState(PLAYERS);
  // Donner beaucoup d'argent
  s.players[0].money = 99999;
  s.players[1].money = 99999;
  return s;
}

function ownLeague(state, playerId, ids) {
  for (const id of ids) {
    getPropertyState(state, id).ownerId = playerId;
  }
}

// Eredivisie : 6 (PSV), 8 (Ajax), 9 (Feyenoord)
const EREDIVISIE = [6, 8, 9];

describe('Construction', () => {
  test('refus si groupe incomplet', () => {
    const s = makeState();
    getPropertyState(s, 6).ownerId = 0;
    getPropertyState(s, 8).ownerId = 0;
    // Feyenoord (9) appartient à personne
    assert.equal(canBuild(s, 0, 6).ok, false);
  });

  test('construction équilibrée — on doit construire sur le plus faible', () => {
    const s = makeState();
    ownLeague(s, 0, EREDIVISIE);
    buildOnProperty(s, 0, 6); // PSV : 1 CE
    // Ajax et Feyenoord sont à 0 → PSV est à 1, on ne peut pas construire à nouveau sur PSV
    assert.equal(canBuild(s, 0, 6).ok, false);
    // Mais on peut sur Ajax
    assert.equal(canBuild(s, 0, 8).ok, true);
  });

  test('construction jusqu\'au SNG', () => {
    const s = makeState();
    ownLeague(s, 0, EREDIVISIE);
    // Construire 4 CE sur chaque, puis SNG sur PSV
    for (let ce = 0; ce < 4; ce++) {
      buildOnProperty(s, 0, 6);
      buildOnProperty(s, 0, 8);
      buildOnProperty(s, 0, 9);
    }
    assert.equal(getPropertyState(s, 6).buildings, 4);
    // Construire SNG sur PSV
    buildOnProperty(s, 0, 6);
    assert.equal(getPropertyState(s, 6).buildings, 5);
    // 4 CE retournent à la banque
    assert.equal(s.bank.ceStock, CONFIG.MAX_CE - 4 * 3 + 4); // 32 - 12 + 4 = 24
  });

  test('stock de 32 CE : pénurie', () => {
    const s = makeState();
    // Forcer le stock à 0
    s.bank.ceStock = 0;
    ownLeague(s, 0, EREDIVISIE);
    assert.equal(canBuild(s, 0, 6).ok, false);
  });

  test('stock de 12 SNG : pénurie', () => {
    const s = makeState();
    s.bank.sngStock = 0;
    ownLeague(s, 0, EREDIVISIE);
    // Mettre tous les clubs à 4 CE
    for (const id of EREDIVISIE) getPropertyState(s, id).buildings = 4;
    assert.equal(canBuild(s, 0, 6).ok, false);
  });

  test('revente à 50 % du coût', () => {
    const s = makeState();
    ownLeague(s, 0, EREDIVISIE);
    buildOnProperty(s, 0, 6);
    buildOnProperty(s, 0, 8);
    buildOnProperty(s, 0, 9);
    const before = s.players[0].money;
    sellBuilding(s, 0, 6); // PSV buildCost = 50
    assert.equal(s.players[0].money, before + 25); // 50 × 50 % = 25
  });

  test('revente SNG → 4 CE restitués', () => {
    const s = makeState();
    ownLeague(s, 0, EREDIVISIE);
    for (let ce = 0; ce < 4; ce++) {
      buildOnProperty(s, 0, 6);
      buildOnProperty(s, 0, 8);
      buildOnProperty(s, 0, 9);
    }
    buildOnProperty(s, 0, 6); // SNG sur PSV
    buildOnProperty(s, 0, 8); // SNG sur Ajax
    buildOnProperty(s, 0, 9); // SNG sur Feyenoord
    const stockBefore = s.bank.ceStock;
    sellBuilding(s, 0, 6); // Revendre SNG PSV → 4 CE reviennent
    assert.equal(s.bank.ceStock, stockBefore + 4);
    assert.equal(getPropertyState(s, 6).buildings, 4);
  });
});
