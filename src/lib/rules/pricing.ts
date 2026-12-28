import { assertXof, MoneyError, percentOf } from "./money";

export type QuoteLine = { variantId: number; quantity: number; unitPrice: number };
export type CouponRule = {
  code: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  minSubtotal: number;
};
export type Quote = {
  subtotal: number;
  discountTotal: number;
  deliveryFee: number;
  taxTotal: number;
  grandTotal: number;
  couponCode: string | null;
};

export const MAX_LINE_QUANTITY = 99;

/** Prix effectif d'une variante : prix promotionnel s'il existe, sinon prix normal. */
export function effectivePrice(price: number, salePrice: number | null): number {
  assertXof(price, "prix");
  if (salePrice === null || salePrice === undefined) return price;
  assertXof(salePrice, "prix promotionnel");
  if (salePrice < 0 || salePrice > price) throw new MoneyError("le prix promotionnel doit être compris entre 0 et le prix normal");
  return salePrice;
}

/** Vérifie qu'un coupon est utilisable à une date donnée. Renvoie un message d'erreur ou null. */
export function couponBlockingReason(
  coupon: { status: string; startsAt: string | null; endsAt: string | null; usageLimit: number | null; usedCount: number },
  now: Date,
): string | null {
  if (coupon.status !== "active") return "Ce code promotionnel n'est plus actif.";
  if (coupon.startsAt && new Date(coupon.startsAt) > now) return "Ce code promotionnel n'est pas encore valable.";
  if (coupon.endsAt && new Date(coupon.endsAt) < now) return "Ce code promotionnel a expiré.";
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) return "Ce code promotionnel a atteint sa limite d'utilisation.";
  return null;
}

/**
 * Calcule le devis : sous-total, réduction (coupon), frais de livraison et total.
 * Doit être appelé côté serveur uniquement, avec des prix relus en base.
 */
export function computeQuote(input: {
  lines: QuoteLine[];
  coupon?: CouponRule | null;
  deliveryFee: number;
}): Quote {
  assertXof(input.deliveryFee, "frais de livraison");
  let subtotal = 0;
  for (const line of input.lines) {
    if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > MAX_LINE_QUANTITY) {
      throw new MoneyError(`quantité invalide (1 à ${MAX_LINE_QUANTITY})`);
    }
    assertXof(line.unitPrice, "prix unitaire");
    subtotal += line.quantity * line.unitPrice;
  }
  let discountTotal = 0;
  const coupon = input.coupon ?? null;
  if (coupon) {
    if (subtotal < coupon.minSubtotal) {
      throw new MoneyError(`Le code ${coupon.code} nécessite un panier d'au moins ${coupon.minSubtotal} FCFA.`);
    }
    discountTotal =
      coupon.discountType === "percent" ? percentOf(subtotal, coupon.discountValue) : Math.min(coupon.discountValue, subtotal);
  }
  const taxTotal = 0; // TVA configurable : 0 tant que non paramétrée (voir site_settings.tax)
  const grandTotal = subtotal - discountTotal + input.deliveryFee + taxTotal;
  return {
    subtotal,
    discountTotal,
    deliveryFee: input.deliveryFee,
    taxTotal,
    grandTotal,
    couponCode: coupon ? coupon.code : null,
  };
}

/** Frais de livraison selon règle : gratuit au-delà d'un seuil, sinon montant fixe. */
export function deliveryFeeFor(
  subtotalAfterDiscount: number,
  rule: { feeXof: number; freeOverXof: number | null; minOrderXof: number },
): number {
  if (subtotalAfterDiscount < rule.minOrderXof) {
    throw new MoneyError(`Montant minimum de commande pour cette livraison : ${rule.minOrderXof} FCFA.`);
  }
  if (rule.freeOverXof !== null && subtotalAfterDiscount >= rule.freeOverXof) return 0;
  return rule.feeXof;
}
