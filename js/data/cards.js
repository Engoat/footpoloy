// cards.js — définition des 32 cartes (Mercato + FIFA)

export const CARD_DECK = {
  MERCATO: 'mercato',
  FIFA: 'fifa',
};

export const CARD_EFFECT = {
  MOVE_TO: 'move_to',               // aller à une case précise
  MOVE_RELATIVE: 'move_relative',   // avancer/reculer de N cases
  MOVE_TO_NEAREST_STADIUM: 'move_to_nearest_stadium',
  MOVE_TO_NEAREST_EQUIPMENTIER: 'move_to_nearest_equipmentier',
  RECEIVE: 'receive',               // recevoir de la banque
  PAY: 'pay',                       // payer à la cagnotte
  RECEIVE_FROM_PLAYERS: 'receive_from_players',  // chaque joueur te verse
  PAY_TO_PLAYERS: 'pay_to_players', // tu verses à chaque joueur
  REPAIRS: 'repairs',               // payer X par CE + Y par SNG
  GO_TO_JAIL: 'go_to_jail',
  GET_OUT_OF_JAIL: 'get_out_of_jail', // carte conservable
};

// keepable : true → carte conservée par le joueur (Remontée directe)
export const MERCATO_CARDS = [
  {
    id: 'M1', deck: CARD_DECK.MERCATO,
    text: 'Signature d\'un contrat TV record ! Avance jusqu\'aux Droits TV.',
    effect: CARD_EFFECT.MOVE_TO, target: 0, collectGo: true,
  },
  {
    id: 'M2', deck: CARD_DECK.MERCATO,
    text: 'Le Real Madrid t\'invite au Bernabéu pour négocier : avance jusqu\'au Real Madrid.',
    effect: CARD_EFFECT.MOVE_TO, target: 39, collectGo: true,
  },
  {
    id: 'M3', deck: CARD_DECK.MERCATO,
    text: 'Match de gala en Bavière : avance jusqu\'au Bayern Munich.',
    effect: CARD_EFFECT.MOVE_TO, target: 24, collectGo: true,
  },
  {
    id: 'M4', deck: CARD_DECK.MERCATO,
    text: 'Tournée au Portugal : avance jusqu\'au Sporting CP.',
    effect: CARD_EFFECT.MOVE_TO, target: 11, collectGo: true,
  },
  {
    id: 'M5', deck: CARD_DECK.MERCATO,
    text: 'Déplacement de supporters : avance jusqu\'au stade le plus proche. Si un joueur le possède, paie-lui le double du loyer. Sinon tu peux l\'acheter.',
    effect: CARD_EFFECT.MOVE_TO_NEAREST_STADIUM, doubleRent: true, collectGo: true,
  },
  {
    id: 'M6', deck: CARD_DECK.MERCATO,
    text: 'Déplacement de supporters : avance jusqu\'au stade le plus proche. Si un joueur le possède, paie-lui le double du loyer. Sinon tu peux l\'acheter.',
    effect: CARD_EFFECT.MOVE_TO_NEAREST_STADIUM, doubleRent: true, collectGo: true,
  },
  {
    id: 'M7', deck: CARD_DECK.MERCATO,
    text: 'Contrat d\'équipementier : avance jusqu\'à l\'équipementier le plus proche. S\'il appartient à un joueur, lance les dés et paie-lui 10 fois le résultat.',
    effect: CARD_EFFECT.MOVE_TO_NEAREST_EQUIPMENTIER, forcedMultiplier: 10, collectGo: true,
  },
  {
    id: 'M8', deck: CARD_DECK.MERCATO,
    text: 'Prime de qualification européenne : la banque te verse 50.',
    effect: CARD_EFFECT.RECEIVE, amount: 50,
  },
  {
    id: 'M9', deck: CARD_DECK.MERCATO,
    text: 'Remontée directe — Tu peux quitter la Relégation gratuitement. Conserve cette carte.',
    effect: CARD_EFFECT.GET_OUT_OF_JAIL, keepable: true,
  },
  {
    id: 'M10', deck: CARD_DECK.MERCATO,
    text: 'Contre-attaque ratée : recule de 3 cases.',
    effect: CARD_EFFECT.MOVE_RELATIVE, steps: -3, collectGo: true,
  },
  {
    id: 'M11', deck: CARD_DECK.MERCATO,
    text: 'Scandale de matchs truqués : Relégué ! Va directement en Relégation sans passer par les Droits TV.',
    effect: CARD_EFFECT.GO_TO_JAIL,
  },
  {
    id: 'M12', deck: CARD_DECK.MERCATO,
    text: 'Mise aux normes UEFA de tes infrastructures : paie 25 par Centre d\'entraînement et 100 par Stade nouvelle génération.',
    effect: CARD_EFFECT.REPAIRS, perCE: 25, perSNG: 100,
  },
  {
    id: 'M13', deck: CARD_DECK.MERCATO,
    text: 'Carton jaune pour contestation : amende de 15.',
    effect: CARD_EFFECT.PAY, amount: 15,
  },
  {
    id: 'M14', deck: CARD_DECK.MERCATO,
    text: 'Match au sommet à Wembley : avance jusqu\'à Wembley.',
    effect: CARD_EFFECT.MOVE_TO, target: 15, collectGo: true,
  },
  {
    id: 'M15', deck: CARD_DECK.MERCATO,
    text: 'Élu président de la Ligue : verse 50 à chaque joueur.',
    effect: CARD_EFFECT.PAY_TO_PLAYERS, amount: 50,
  },
  {
    id: 'M16', deck: CARD_DECK.MERCATO,
    text: 'Vente d\'un jeune talent au prix fort : reçois 150.',
    effect: CARD_EFFECT.RECEIVE, amount: 150,
  },
];

export const FIFA_CARDS = [
  {
    id: 'F1', deck: CARD_DECK.FIFA,
    text: 'Le calendrier FIFA te favorise : avance jusqu\'aux Droits TV.',
    effect: CARD_EFFECT.MOVE_TO, target: 0, collectGo: true,
  },
  {
    id: 'F2', deck: CARD_DECK.FIFA,
    text: 'Erreur de la FIFA dans le calcul des primes, en ta faveur : reçois 200.',
    effect: CARD_EFFECT.RECEIVE, amount: 200,
  },
  {
    id: 'F3', deck: CARD_DECK.FIFA,
    text: 'Blessure de ton capitaine, frais médicaux : paie 50.',
    effect: CARD_EFFECT.PAY, amount: 50,
  },
  {
    id: 'F4', deck: CARD_DECK.FIFA,
    text: 'Vente de maillots collectors : reçois 50.',
    effect: CARD_EFFECT.RECEIVE, amount: 50,
  },
  {
    id: 'F5', deck: CARD_DECK.FIFA,
    text: 'Remontée directe — Tu peux quitter la Relégation gratuitement. Conserve cette carte.',
    effect: CARD_EFFECT.GET_OUT_OF_JAIL, keepable: true,
  },
  {
    id: 'F6', deck: CARD_DECK.FIFA,
    text: 'Contrôle antidopage positif : Relégué ! Va directement en Relégation sans passer par les Droits TV.',
    effect: CARD_EFFECT.GO_TO_JAIL,
  },
  {
    id: 'F7', deck: CARD_DECK.FIFA,
    text: 'Prime de Coupe du Monde des clubs : reçois 100.',
    effect: CARD_EFFECT.RECEIVE, amount: 100,
  },
  {
    id: 'F8', deck: CARD_DECK.FIFA,
    text: 'Remboursement de la FIFA : reçois 20.',
    effect: CARD_EFFECT.RECEIVE, amount: 20,
  },
  {
    id: 'F9', deck: CARD_DECK.FIFA,
    text: 'Jubilé de ta légende : chaque joueur te verse 10.',
    effect: CARD_EFFECT.RECEIVE_FROM_PLAYERS, amount: 10,
  },
  {
    id: 'F10', deck: CARD_DECK.FIFA,
    text: 'Fonds de solidarité FIFA : reçois 100.',
    effect: CARD_EFFECT.RECEIVE, amount: 100,
  },
  {
    id: 'F11', deck: CARD_DECK.FIFA,
    text: 'Rénovation d\'urgence du centre médical : paie 100.',
    effect: CARD_EFFECT.PAY, amount: 100,
  },
  {
    id: 'F12', deck: CARD_DECK.FIFA,
    text: 'Formation des jeunes, cotisation au centre de formation : paie 50.',
    effect: CARD_EFFECT.PAY, amount: 50,
  },
  {
    id: 'F13', deck: CARD_DECK.FIFA,
    text: 'Consultant sur une chaîne sportive : reçois 25.',
    effect: CARD_EFFECT.RECEIVE, amount: 25,
  },
  {
    id: 'F14', deck: CARD_DECK.FIFA,
    text: 'Audit FIFA des infrastructures : paie 40 par Centre d\'entraînement et 115 par Stade nouvelle génération.',
    effect: CARD_EFFECT.REPAIRS, perCE: 40, perSNG: 115,
  },
  {
    id: 'F15', deck: CARD_DECK.FIFA,
    text: 'Trophée du fair-play, 2e place : reçois 10.',
    effect: CARD_EFFECT.RECEIVE, amount: 10,
  },
  {
    id: 'F16', deck: CARD_DECK.FIFA,
    text: 'Droits d\'image d\'un ancien joueur : reçois 100.',
    effect: CARD_EFFECT.RECEIVE, amount: 100,
  },
];

/** Mélange un tableau en place (Fisher-Yates) */
export function shuffle(arr, rng = Math.random) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Crée les deux paquets mélangés */
export function createDecks(rng = Math.random) {
  return {
    mercato: shuffle([...MERCATO_CARDS], rng),
    fifa: shuffle([...FIFA_CARDS], rng),
  };
}
