// loans.js — prêts entre joueurs

import { CONFIG } from '../data/config.js';
import { addEntry } from './log.js';

let _loanIdCounter = 0;

/**
 * Crée un prêt entre deux joueurs.
 * @returns {object} le prêt créé
 */
export function createLoan(state, lenderId, borrowerId, amount, rate, turns) {
  if (lenderId === borrowerId) throw new Error('On ne se prête pas à soi-même');
  if (amount <= 0 || !Number.isInteger(amount)) throw new Error('Montant invalide');
  if (rate < 0 || rate > CONFIG.MAX_LOAN_RATE) throw new Error('Taux invalide');
  if (turns < CONFIG.MIN_LOAN_TURNS || turns > CONFIG.MAX_LOAN_TURNS) throw new Error('Durée invalide');

  const lender = state.players[lenderId];
  const borrower = state.players[borrowerId];

  if (lender.money < amount) throw new Error('Le prêteur n\'a pas assez de liquide');

  const totalDue = Math.ceil(amount * (1 + rate / 100));

  const loan = {
    id: ++_loanIdCounter,
    lenderId,
    borrowerId,
    amount,
    rate,
    turns,        // tours restants avant échéance
    totalDue,
    active: true,
  };

  lender.money -= amount;
  borrower.money += amount;

  lender.loans.given.push(loan);
  borrower.loans.received.push(loan);

  addEntry(state.log, state.turnNumber,
    `Prêt #${loan.id} : ${lender.name} prête ${amount} M€ à ${borrower.name} ` +
    `(${rate} %, ${turns} tours, total dû : ${totalDue} M€).`, 'loan');

  return loan;
}

/**
 * Décrémente les compteurs des prêts reçus par le joueur dont le tour vient de se terminer.
 */
export function tickLoans(state, borrowerId) {
  const borrower = state.players[borrowerId];
  for (const loan of borrower.loans.received) {
    if (!loan.active) continue;
    loan.turns--;
  }
}

/**
 * Prélève automatiquement les prêts échus au début du tour de l'emprunteur.
 * Retourne la liste des prêts prélevés (ou mis en dette).
 */
export function collectDueLoans(state, borrowerId) {
  const borrower = state.players[borrowerId];
  const due = borrower.loans.received.filter(l => l.active && l.turns <= 0);

  for (const loan of due) {
    _repayLoan(state, loan, borrowerId, false);
  }

  return due;
}

/**
 * Remboursement anticipé par l'emprunteur.
 */
export function repayLoanEarly(state, borrowerId, loanId) {
  const borrower = state.players[borrowerId];
  const loan = borrower.loans.received.find(l => l.id === loanId && l.active);
  if (!loan) throw new Error('Prêt introuvable');
  _repayLoan(state, loan, borrowerId, true);
}

/**
 * Logique interne de remboursement.
 */
function _repayLoan(state, loan, borrowerId, isEarly) {
  const borrower = state.players[borrowerId];
  const lender = state.players[loan.lenderId];

  if (borrower.money < loan.totalDue) {
    // Mode dette géré en dehors
    throw new Error(`DEBT:${loan.totalDue}`);
  }

  borrower.money -= loan.totalDue;
  lender.money += loan.totalDue;
  loan.active = false;

  const label = isEarly ? 'anticipé' : 'à l\'échéance';
  addEntry(state.log, state.turnNumber,
    `Prêt #${loan.id} remboursé ${label} : ${borrower.name} rembourse ${loan.totalDue} M€ à ${lender.name}.`, 'loan');
}

/**
 * Annule tous les prêts actifs d'un emprunteur (faillite — emprunteur).
 * Exception : si la faillite est causée par un prêt, le prêteur concerné est le créancier
 * et ce prêt n'est pas annulé ici (géré dans bankruptcy.js).
 */
export function cancelLoansOnBorrowerBankruptcy(state, borrowerId, exceptLoanId = null) {
  const borrower = state.players[borrowerId];
  for (const loan of borrower.loans.received) {
    if (!loan.active) continue;
    if (loan.id === exceptLoanId) continue;
    loan.active = false;
    addEntry(state.log, state.turnNumber,
      `Prêt #${loan.id} annulé : faillite de ${borrower.name}.`, 'loan');
  }
}

/**
 * Transfère les créances d'un prêteur en faillite (envers un joueur créancier).
 */
export function transferCreditsOnLenderBankruptcy(state, lenderId, newLenderId) {
  const lender = state.players[lenderId];
  for (const loan of lender.loans.given) {
    if (!loan.active) continue;
    loan.lenderId = newLenderId;
    // Mettre à jour dans les prêts reçus de l'emprunteur
    const borrower = state.players[loan.borrowerId];
    // La référence objet est partagée, la mise à jour suffit
    addEntry(state.log, state.turnNumber,
      `Prêt #${loan.id} transféré à ${state.players[newLenderId].name} (faillite de ${lender.name}).`, 'loan');
  }
}

/**
 * Annule les créances d'un prêteur en faillite envers la banque.
 */
export function cancelCreditsOnLenderBankruptcy(state, lenderId) {
  const lender = state.players[lenderId];
  for (const loan of lender.loans.given) {
    if (!loan.active) continue;
    loan.active = false;
    addEntry(state.log, state.turnNumber,
      `Prêt #${loan.id} annulé : faillite de ${lender.name} envers la banque.`, 'loan');
  }
}

/**
 * Renégocie un prêt (accord des deux parties).
 */
export function renegotiateLoan(state, loanId, newTurns, newTotalDue) {
  const loan = _findActiveLoan(state, loanId);
  if (!loan) throw new Error('Prêt introuvable ou inactif');

  const old = { turns: loan.turns, totalDue: loan.totalDue };
  loan.turns = newTurns;
  loan.totalDue = newTotalDue;

  addEntry(state.log, state.turnNumber,
    `Prêt #${loanId} renégocié : durée ${old.turns}→${newTurns} tours, total dû ${old.totalDue}→${newTotalDue} M€.`, 'loan');
}

function _findActiveLoan(state, loanId) {
  for (const player of state.players) {
    const loan = player.loans.given.find(l => l.id === loanId && l.active);
    if (loan) return loan;
  }
  return null;
}
