/**
 * Unités et conversions explicites.
 * Règle métier : aucune conversion implicite entre masse et volume (1 L ≠ 1 kg).
 * Les quantités de base sont stockées en grammes (masse), millilitres (volume) ou pièces.
 */

export type UnitType = "mass" | "volume" | "piece";
export type UnitCode = "g" | "kg" | "ml" | "cl" | "L" | "piece";

const UNITS: Record<UnitCode, { dimension: UnitType; factor: number; label: string }> = {
  g: { dimension: "mass", factor: 1, label: "g" },
  kg: { dimension: "mass", factor: 1000, label: "kg" },
  ml: { dimension: "volume", factor: 1, label: "ml" },
  cl: { dimension: "volume", factor: 10, label: "cl" },
  L: { dimension: "volume", factor: 1000, label: "L" },
  piece: { dimension: "piece", factor: 1, label: "pièce" },
};

export class UnitError extends Error {}

export function parseUnitCode(raw: string): UnitCode | null {
  const v = raw.trim().toLowerCase();
  const map: Record<string, UnitCode> = {
    g: "g", gr: "g", gramme: "g", grammes: "g",
    kg: "kg", kilo: "kg", kilogramme: "kg", kilogrammes: "kg",
    ml: "ml", millilitre: "ml", millilitres: "ml",
    cl: "cl", centilitre: "cl",
    l: "L", litre: "L", litres: "L",
    piece: "piece", pièce: "piece", pieces: "piece", pièces: "piece", pc: "piece", unité: "piece", unite: "piece",
  };
  return map[v] ?? map[raw.trim()] ?? null;
}

export function unitDimension(unit: UnitCode): UnitType {
  return UNITS[unit].dimension;
}

export function unitLabel(unit: UnitCode): string {
  return UNITS[unit].label;
}

/** Convertit une quantité affichée en quantité de base entière (g, ml ou pièces). */
export function toBaseAmount(value: number, unit: UnitCode, expected?: UnitType): { dimension: UnitType; base: number } {
  const def = UNITS[unit];
  if (!def) throw new UnitError(`unité inconnue : ${unit}`);
  if (expected && expected !== def.dimension) {
    throw new UnitError(`l'unité ${unit} ne correspond pas au type ${expected}`);
  }
  if (!Number.isFinite(value) || value <= 0) throw new UnitError("la quantité nette doit être strictement positive");
  const base = Math.round(value * def.factor);
  if (base <= 0) throw new UnitError("la quantité nette est trop petite");
  return { dimension: def.dimension, base };
}

/** Convertit une quantité entre deux unités de même dimension ; refuse masse ↔ volume. */
export function convertQuantity(value: number, from: UnitCode, to: UnitCode): number {
  if (UNITS[from].dimension !== UNITS[to].dimension) {
    throw new UnitError(`conversion impossible de ${from} vers ${to} : pas de conversion implicite entre masse et volume`);
  }
  return (value * UNITS[from].factor) / UNITS[to].factor;
}

/**
 * Prix de référence explicite : au kg pour la masse, au litre pour le volume, à la pièce sinon.
 * Calcul entier (arrondi à l'entier XOF le plus proche).
 */
export function referencePrice(
  priceXof: number,
  baseAmount: number,
  dimension: UnitType,
): { amount: number; unitLabel: "kg" | "L" | "pièce" } {
  if (dimension === "mass") return { amount: Math.round((priceXof * 1000) / baseAmount), unitLabel: "kg" };
  if (dimension === "volume") return { amount: Math.round((priceXof * 1000) / baseAmount), unitLabel: "L" };
  return { amount: priceXof, unitLabel: "pièce" };
}

/** Libellé lisible d'une quantité nette, ex. "0,5 L" ou "5 kg". */
export function formatNet(netValue: number, unit: UnitCode): string {
  const v = Number.isInteger(netValue) ? String(netValue) : String(netValue).replace(".", ",");
  return `${v} ${unitLabel(unit)}`;
}
