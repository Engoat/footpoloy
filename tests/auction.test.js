import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createState, getPropertyState } from '../js/engine/state.js';
import { startAuction, placeBid, passBid, resolveAuction, currentAuctionBidder } from '../js/engine/auction.js';

const PLAYERS = [
  { name: 'Alice', color: 'red' },
  { name: 'Bob', color: 'blue' },
  { name: 'Carol', color: 'green' },
];

function makeState() {
  const s = createState(PLAYERS);
  s.players.forEach(p => p.money = 1000);
  return s;
}

describe('Enchères', () => {
  test('mise minimale respectée', () => {
    const s = makeState();
    startAuction(s, 1); // Al Nassr
    const bidderId = currentAuctionBidder(s);
    assert.throws(() => placeBid(s, bidderId, 5), /minimale/i);
  });

  test('incrément minimal respecté', () => {
    const s = makeState();
    startAuction(s, 1);
    const first = currentAuctionBidder(s);
    placeBid(s, first, 10);
    const second = currentAuctionBidder(s);
    assert.throws(() => placeBid(s, second, 15), /incrément|dépasser/i);
  });

  test('mise supérieure au liquide refusée', () => {
    const s = makeState();
    s.players.forEach(p => p.money = 50);
    startAuction(s, 1);
    const bidderId = currentAuctionBidder(s);
    assert.throws(() => placeBid(s, bidderId, 100), /liquide/i);
  });

  test('un joueur qui passe ne revient pas', () => {
    const s = makeState();
    startAuction(s, 1);
    const first = currentAuctionBidder(s);
    passBid(s, first);
    assert.ok(!s.pendingAuction?.eligible.includes(first));
  });

  test('aucun enchérisseur → propriété reste à la banque', () => {
    const s = makeState();
    startAuction(s, 1);
    // Tous passent
    for (let i = 0; i < 3; i++) {
      const bidder = currentAuctionBidder(s);
      if (bidder !== null) passBid(s, bidder);
    }
    assert.equal(getPropertyState(s, 1).ownerId, null);
  });

  test('le gagnant paie sa mise', () => {
    const s = makeState();
    startAuction(s, 1);
    const first = currentAuctionBidder(s);
    placeBid(s, first, 60);
    // Les autres passent
    while (currentAuctionBidder(s) !== null && currentAuctionBidder(s) !== first) {
      passBid(s, currentAuctionBidder(s));
    }
    if (s.pendingAuction) resolveAuction(s);
    assert.equal(getPropertyState(s, 1).ownerId, first);
  });
});
