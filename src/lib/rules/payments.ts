import crypto from "node:crypto";

/**
 * Règles de paiement : états normalisés, signature HMAC des webhooks, idempotence.
 * Un retour navigateur ne confirme jamais un paiement : seule une notification signée et vérifiée le fait.
 */

export const PAYMENT_STATUSES = [
  "pending",
  "authorized",
  "paid",
  "failed",
  "cancelled",
  "refunded",
  "partially_refunded",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const WEBHOOK_TOLERANCE_SECONDS = 300;

export function hmacHex(secret: string, message: string): string {
  return crypto.createHmac("sha256", secret).update(message).digest("hex");
}

export function signWebhook(secret: string, timestamp: number, rawBody: string): string {
  return hmacHex(secret, `${timestamp}.${rawBody}`);
}

export function payloadHash(rawBody: string): string {
  return crypto.createHash("sha256").update(rawBody).digest("hex");
}

/** Vérifie la signature et la fraîcheur de la notification (protection contre le rejeu). */
export function verifyWebhookSignature(input: {
  secret: string;
  timestamp: string | null;
  signature: string | null;
  rawBody: string;
  now?: number;
}): { ok: true } | { ok: false; reason: string } {
  if (!input.secret) return { ok: false, reason: "secret non configuré" };
  if (!input.timestamp || !input.signature) return { ok: false, reason: "en-têtes de signature manquants" };
  const ts = Number(input.timestamp);
  if (!Number.isInteger(ts)) return { ok: false, reason: "horodatage invalide" };
  const now = Math.floor((input.now ?? Date.now()) / 1000);
  if (Math.abs(now - ts) > WEBHOOK_TOLERANCE_SECONDS) return { ok: false, reason: "notification expirée" };
  const expected = Buffer.from(signWebhook(input.secret, ts, input.rawBody), "hex");
  const received = Buffer.from(input.signature, "hex");
  if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) {
    return { ok: false, reason: "signature incorrecte" };
  }
  return { ok: true };
}

/** Correspondance entre types d'événements prestataire et états normalisés. */
export function mapEventToStatus(eventType: string): PaymentStatus | null {
  switch (eventType) {
    case "payment.succeeded":
      return "paid";
    case "payment.authorized":
      return "authorized";
    case "payment.failed":
      return "failed";
    case "payment.cancelled":
      return "cancelled";
    case "refund.succeeded":
      return "refunded";
    default:
      return null;
  }
}

/** Montant et devise de l'événement doivent correspondre exactement à la tentative de paiement. */
export function checkAmountAndCurrency(
  attempt: { amount: number; currencyCode: string },
  event: { amount: number; currencyCode: string },
): { ok: true } | { ok: false; reason: string } {
  if (attempt.currencyCode !== event.currencyCode) return { ok: false, reason: "devise différente de la commande" };
  if (attempt.amount !== event.amount) return { ok: false, reason: "montant différent de la commande" };
  return { ok: true };
}

/** Une tentative déjà payée ne peut pas revenir en attente ou en échec (protection contre les notifications désordonnées). */
export function canMoveAttempt(from: PaymentStatus, to: PaymentStatus): boolean {
  if (from === to) return true;
  if (from === "paid") return to === "refunded" || to === "partially_refunded";
  if (from === "refunded") return false;
  // Paiement reçu après annulation (délai dépassé) : on l'enregistre, un remboursement sera demandé.
  if (from === "cancelled") return to === "paid";
  return true;
}
