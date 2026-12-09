// dice.js — lancer de dés avec RNG injectable (pour tests déterministes)

/**
 * Retourne un RNG par défaut (Math.random).
 */
export function defaultRng() {
  return Math.random;
}

/**
 * Crée un RNG déterministe à partir d'une séquence de valeurs prédéfinies.
 * Chaque appel consomme la prochaine valeur (entre 0 et 1 exclusif).
 * Utilisé pour les tests.
 */
export function seededRng(sequence) {
  let index = 0;
  return function () {
    const val = sequence[index % sequence.length];
    index++;
    return val;
  };
}

/**
 * Lance un dé à 6 faces.
 * @param {function} rng - fonction retournant un float [0, 1)
 * @returns {number} 1–6
 */
export function rollDie(rng) {
  return Math.floor(rng() * 6) + 1;
}

/**
 * Lance les deux dés.
 * @param {function} rng
 * @returns {{ die1: number, die2: number, total: number, isDouble: boolean }}
 */
export function rollDice(rng) {
  const die1 = rollDie(rng);
  const die2 = rollDie(rng);
  return {
    die1,
    die2,
    total: die1 + die2,
    isDouble: die1 === die2,
  };
}
