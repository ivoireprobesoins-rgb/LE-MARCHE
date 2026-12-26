/** Montants monétaires : entiers XOF (aucun flottant binaire dans les calculs). */

export class MoneyError extends Error {}

export function assertXof(amount: number, label = "montant"): number {
  if (!Number.isSafeInteger(amount)) throw new MoneyError(`${label} doit être un entier XOF`);
  return amount;
}

/** Formate en FCFA avec séparateur de milliers espace insécable, ex. "12 500 FCFA". */
export function formatXof(amount: number): string {
  const n = Math.trunc(amount);
  const sign = n < 0 ? "-" : "";
  const digits = Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u202F");
  return `${sign}${digits}\u00A0FCFA`;
}

/** Pourcentage entier avec arrondi à l'entier le plus proche (demi vers le haut). */
export function percentOf(amount: number, percent: number): number {
  assertXof(amount);
  if (!Number.isInteger(percent) || percent < 0 || percent > 100) {
    throw new MoneyError("le pourcentage doit être un entier entre 0 et 100");
  }
  return Math.floor((amount * percent + 50) / 100);
}
