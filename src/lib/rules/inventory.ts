/**
 * Règles de stock.
 * Stock vendable = stock physique (onHand) − réservations − quantités non vendables (endommagées).
 * Les lots périssables sont consommés selon FEFO (première péremption, première sortie).
 */

export type StockPosition = { onHand: number; reserved: number; damaged: number };

export function sellableQuantity(p: StockPosition): number {
  return Math.max(0, p.onHand - p.reserved - p.damaged);
}

export type LotRow = { id: number; expiryDate: string | null; quantityRemaining: number };

/** Ordre FEFO : date de péremption croissante, lots sans date en dernier, puis ancienneté (id). */
export function fefoSort<T extends LotRow>(lots: T[]): T[] {
  return [...lots].sort((a, b) => {
    if (a.expiryDate && b.expiryDate) return a.expiryDate < b.expiryDate ? -1 : a.expiryDate > b.expiryDate ? 1 : a.id - b.id;
    if (a.expiryDate) return -1;
    if (b.expiryDate) return 1;
    return a.id - b.id;
  });
}

export type LotAllocation = { lotId: number; quantity: number };

/** Répartit une sortie de stock sur les lots FEFO. Renvoie aussi le reliquat non couvert. */
export function allocateFefo(lots: LotRow[], quantity: number): { allocations: LotAllocation[]; shortfall: number } {
  if (!Number.isInteger(quantity) || quantity < 0) throw new Error("quantité de sortie invalide");
  let remaining = quantity;
  const allocations: LotAllocation[] = [];
  for (const lot of fefoSort(lots)) {
    if (remaining === 0) break;
    if (lot.quantityRemaining <= 0) continue;
    const take = Math.min(lot.quantityRemaining, remaining);
    allocations.push({ lotId: lot.id, quantity: take });
    remaining -= take;
  }
  return { allocations, shortfall: remaining };
}

/** Un lot périmé ne doit plus être vendu. */
export function isExpired(expiryDate: string | null, today: string): boolean {
  return expiryDate !== null && expiryDate < today;
}

export function isLowStock(p: StockPosition, threshold: number): boolean {
  return sellableQuantity(p) <= threshold;
}
