import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../js/engine/state.js';
import { createLoan, tickLoans, collectDueLoans, repayLoanEarly, cancelLoansOnBorrowerBankruptcy, transferCreditsOnLenderBankruptcy } from '../js/engine/loans.js';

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

describe('Prêts', () => {
  test('calcul du total dû', () => {
    const s = makeState();
    const loan = createLoan(s, 0, 1, 300, 20, 3);
    assert.equal(loan.totalDue, Math.ceil(300 * 1.20)); // 360
  });

  test('décompte des tours', () => {
    const s = makeState();
    const loan = createLoan(s, 0, 1, 100, 0, 3);
    tickLoans(s, 1);
    assert.equal(loan.turns, 2);
    tickLoans(s, 1);
    assert.equal(loan.turns, 1);
    tickLoans(s, 1);
    assert.equal(loan.turns, 0);
  });

  test('prélèvement à l\'échéance', () => {
    const s = makeState();
    const loan = createLoan(s, 0, 1, 100, 0, 1);
    const aliceBefore = s.players[0].money;
    const bobBefore = s.players[1].money;
    tickLoans(s, 1); // turns → 0
    collectDueLoans(s, 1);
    assert.equal(s.players[1].money, bobBefore - 100);
    assert.equal(s.players[0].money, aliceBefore + 100);
    assert.equal(loan.active, false);
  });

  test('remboursement anticipé', () => {
    const s = makeState();
    const loan = createLoan(s, 0, 1, 200, 10, 5);
    const totalDue = loan.totalDue; // 220
    const aliceBefore = s.players[0].money;
    const bobBefore = s.players[1].money;
    repayLoanEarly(s, 1, loan.id);
    assert.equal(s.players[1].money, bobBefore - totalDue);
    assert.equal(s.players[0].money, aliceBefore + totalDue);
    assert.equal(loan.active, false);
  });

  test('annulation à la faillite de l\'emprunteur', () => {
    const s = makeState();
    const loan = createLoan(s, 0, 1, 100, 0, 3);
    cancelLoansOnBorrowerBankruptcy(s, 1);
    assert.equal(loan.active, false);
  });

  test('exception : prêt déclencheur de faillite non annulé', () => {
    const s = makeState();
    const loan1 = createLoan(s, 0, 1, 100, 0, 3);
    const loan2 = createLoan(s, 2, 1, 50, 0, 2);
    cancelLoansOnBorrowerBankruptcy(s, 1, loan1.id);
    assert.equal(loan1.active, true);  // non annulé
    assert.equal(loan2.active, false); // annulé
  });

  test('transfert des créances à la faillite du prêteur', () => {
    const s = makeState();
    const loan = createLoan(s, 0, 1, 100, 0, 3); // Alice prête à Bob
    transferCreditsOnLenderBankruptcy(s, 0, 2);   // Alice fait faillite envers Carol
    assert.equal(loan.lenderId, 2); // créance transférée à Carol
  });

  test('argent transféré immédiatement à la création du prêt', () => {
    const s = makeState();
    const aliceBefore = s.players[0].money;
    const bobBefore = s.players[1].money;
    createLoan(s, 0, 1, 300, 0, 2);
    assert.equal(s.players[0].money, aliceBefore - 300);
    assert.equal(s.players[1].money, bobBefore + 300);
  });
});
