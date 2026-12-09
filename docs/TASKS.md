# FootPoloy — Plan de tâches

Légende : `[ ]` à faire · `[x]` terminé · `[-]` en cours

---

## Phase 1 — Documentation
- [x] `docs/REGLES.md` — livret de règles complet
- [x] `docs/TASKS.md` — ce fichier
- [x] `docs/DECISIONS.md` — décisions hors document

---

## Phase 2 — Données

- [ ] `js/data/config.js` — constantes (argent départ, stock, taux, limites)
- [ ] `js/data/board.js` — les 40 cases avec tous les chiffres
- [ ] `js/data/cards.js` — 16 cartes Mercato + 16 cartes FIFA

---

## Phase 3 — Moteur (pur JS, sans DOM)

- [ ] `js/engine/log.js` — journal d'événements (append, getLog)
- [ ] `js/engine/dice.js` — RNG injectable, rollDice(rng)
- [ ] `js/engine/state.js` — createState(players), serialize/deserialize
- [ ] `js/engine/rent.js` — calculateRent(state, propertyId, diceTotal)
- [ ] `js/engine/properties.js` — buyProperty, buildCE, buildSNG, sellBuilding, mortgage, unmortgage
- [ ] `js/engine/auction.js` — startAuction, placeBid, passBid, resolveAuction
- [ ] `js/engine/shares.js` — buyShares, sellShares, distributeRent avec parts
- [ ] `js/engine/loans.js` — createLoan, tickLoans, repayLoan, renegotiateLoan, cancelLoansOnBankruptcy
- [ ] `js/engine/cards.js` — executeCard(state, card, player) pour les 32 cartes
- [ ] `js/engine/relegation.js` — sendToRelegation, tryEscape (double, paiement, carte), forcedEscape
- [ ] `js/engine/bankruptcy.js` — declareBankruptcy (envers joueur / banque), eliminatePlayer
- [ ] `js/engine/trade.js` — proposeTrade, acceptTrade, rejectTrade
- [ ] `js/engine/turn.js` — machine à états d'un tour complet (lancer, déplacement, résolution, doubles, fin)

---

## Phase 4 — Tests (`node --test`)

- [ ] `tests/rent.test.js` — loyers (nu, doublé, hypothèque, CE/SNG, stades, équipementiers, cartes M5/M7)
- [ ] `tests/building.test.js` — constructions (groupe incomplet, équilibre, stock, pénurie, revente, SNG→CE)
- [ ] `tests/shares.test.js` — parts (plafond 49 %, inactives, suspendues, exemples §5.3, disparition, faillite)
- [ ] `tests/loans.test.js` — prêts (calcul, décompte, prélèvement, anticipé, annulation faillite, transfert)
- [ ] `tests/bankruptcy.test.js` — faillite (envers joueur, envers banque, hypothèques 10 %, fin de partie)
- [ ] `tests/auction.test.js` — enchères (mise min, passes, aucun enchérisseur, dépassement liquide)
- [ ] `tests/cards.test.js` — 32 cartes (chaque carte produit exactement son effet, Remontée directe conservée)
- [ ] `tests/relegation.test.js` — relégation (3 doubles, sortie double sans rejouer, paiement 50, forcée tour 3, carte)
- [ ] `tests/simulation.test.js` — 200 parties automatiques (invariants : argent cohérent, pas de négatif, stock, parts ≤ 49 %, pas de partie infinie)

---

## Phase 5 — Interface utilisateur

- [ ] `index.html` — structure principale
- [ ] `css/base.css` — variables CSS, reset, typographie
- [ ] `css/board.css` — plateau, cases, pions, constructions
- [ ] `css/ui.css` — panneaux, modales, journal
- [ ] `js/ui/setup.js` — écran de configuration (joueurs, noms, couleurs, coup d'envoi)
- [ ] `js/ui/boardView.js` — rendu du plateau, cases, pions, constructions, parts
- [ ] `js/ui/playerPanel.js` — panneau joueur actif + liste compacte autres joueurs
- [ ] `js/ui/logView.js` — journal défilant horodaté
- [ ] `js/ui/modals.js` — toutes les modales (achat, enchère, construction, hypothèque, échange, prêt, parts, carte, dette, faillite, victoire)
- [ ] `js/main.js` — point d'entrée, initialisation, boucle de jeu, liaison moteur ↔ UI

---

## Phase 6 — Animations

- [ ] `js/ui/animations.js` — lancer de dés (~600 ms), déplacement pion case par case, flash vert/rouge argent
- [ ] Option « Vitesse rapide » (coupe les animations)
- [ ] Raccourcis clavier : Espace = lancer, Entrée = fin de tour

---

## Phase 7 — Sauvegarde et export

- [ ] Sauvegarde automatique dans `localStorage` après chaque action (try/catch)
- [ ] Bouton « Reprendre » au lancement si sauvegarde existante
- [ ] Export / import de partie en fichier JSON

---

## Phase 8 — Fichiers de lancement

- [ ] `start.bat` — lancer `npx serve .` ou `python -m http.server 8000` et ouvrir le navigateur
- [ ] `README.md` — comment lancer, comment jouer, résumé des règles

---

## Phase 9 — Vérification finale

- [ ] `node --test` 100 % vert (y compris 200 simulations)
- [ ] Partie test à 3 joueurs couvrant tous les scénarios requis
- [ ] Aucune erreur console
- [ ] Compte rendu dans `docs/DECISIONS.md`
