/** Machine à états des commandes (validation côté serveur de chaque transition). */

export const ORDER_STATUSES = [
  "draft",
  "pending_payment",
  "confirmed",
  "preparing",
  "ready",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  draft: "Brouillon",
  pending_payment: "En attente de paiement",
  confirmed: "Confirmée",
  preparing: "En préparation",
  ready: "Prête (retrait ou remise)",
  shipped: "Expédiée / en livraison",
  delivered: "Livrée",
  cancelled: "Annulée",
  returned: "Retournée",
};

export const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  draft: ["pending_payment", "cancelled"],
  pending_payment: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["shipped", "delivered", "cancelled"],
  shipped: ["delivered", "returned"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};

export class InvalidTransitionError extends Error {}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: OrderStatus, to: OrderStatus): void {
  if (!canTransition(from, to)) {
    throw new InvalidTransitionError(
      `Transition interdite : ${ORDER_STATUS_LABELS[from]} → ${ORDER_STATUS_LABELS[to]}`,
    );
  }
}

/** Passer à « expédiée » ou « livrée » consomme définitivement le stock réservé. */
export function commitsStock(to: OrderStatus): boolean {
  return to === "shipped" || to === "delivered";
}

/** Annuler libère les réservations. */
export function releasesStock(to: OrderStatus): boolean {
  return to === "cancelled";
}

export function isTerminal(status: OrderStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

/** Numéro de commande lisible : LMC-AAAAMMJJ-XXXXX (alphabet sans caractères ambigus). */
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
export function formatOrderNumber(date: Date, random: () => number): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  let suffix = "";
  for (let i = 0; i < 5; i++) suffix += ALPHABET[Math.floor(random() * ALPHABET.length)];
  return `LMC-${y}${m}${d}-${suffix}`;
}

export const ORDER_NUMBER_PATTERN = /^LMC-\d{8}-[23456789A-HJ-NP-Z]{5}$/;

/** Numéro de facture séquentiel par année : FAC-AAAA-000001. */
export function formatInvoiceNumber(year: number, sequence: number): string {
  return `FAC-${year}-${String(sequence).padStart(6, "0")}`;
}

/** Délai de réservation pour une commande en attente de paiement. */
export const PAYMENT_RESERVATION_MINUTES = 30;
