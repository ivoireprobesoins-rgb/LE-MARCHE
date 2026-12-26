import { test } from "node:test";
import assert from "node:assert/strict";
import { computeQuote, couponBlockingReason, deliveryFeeFor, effectivePrice } from "@/lib/rules/pricing";
import { allocateFefo, sellableQuantity, isExpired, fefoSort } from "@/lib/rules/inventory";
import { MoneyError } from "@/lib/rules/money";

test("prix effectif : promotion ne peut pas dépasser le prix normal", () => {
  assert.equal(effectivePrice(5000, null), 5000);
  assert.equal(effectivePrice(5000, 4500), 4500);
  assert.throws(() => effectivePrice(5000, 6000), MoneyError);
});

test("devis : sous-total, coupon pourcentage, frais, total entier", () => {
  const q = computeQuote({
    lines: [
      { variantId: 1, quantity: 2, unitPrice: 4500 },
      { variantId: 2, quantity: 1, unitPrice: 1000 },
    ],
    coupon: { code: "BIENVENUE10", discountType: "percent", discountValue: 10, minSubtotal: 10000 },
    deliveryFee: 1500,
  });
  assert.equal(q.subtotal, 10000);
  assert.equal(q.discountTotal, 1000);
  assert.equal(q.grandTotal, 10500);
  assert.equal(q.couponCode, "BIENVENUE10");
});

test("devis : coupon fixe plafonné au sous-total et seuil minimum", () => {
  const q = computeQuote({
    lines: [{ variantId: 1, quantity: 5, unitPrice: 4000 }],
    coupon: { code: "FAMILLE1500", discountType: "fixed", discountValue: 1500, minSubtotal: 20000 },
    deliveryFee: 0,
  });
  assert.equal(q.discountTotal, 1500);
  assert.equal(q.grandTotal, 18500);
  assert.throws(
    () => computeQuote({ lines: [{ variantId: 1, quantity: 1, unitPrice: 5000 }], coupon: { code: "FAMILLE1500", discountType: "fixed", discountValue: 1500, minSubtotal: 20000 }, deliveryFee: 0 }),
    /20000 FCFA/,
  );
});

test("devis : quantité invalide refusée", () => {
  assert.throws(() => computeQuote({ lines: [{ variantId: 1, quantity: 0, unitPrice: 100 }], deliveryFee: 0 }), MoneyError);
  assert.throws(() => computeQuote({ lines: [{ variantId: 1, quantity: 100, unitPrice: 100 }], deliveryFee: 0 }), MoneyError);
});

test("coupon : statut, dates et limite d'usage", () => {
  const now = new Date("2026-12-26T10:00:00Z");
  const base = { status: "active", startsAt: null, endsAt: null, usageLimit: null, usedCount: 0 };
  assert.equal(couponBlockingReason(base, now), null);
  assert.match(couponBlockingReason({ ...base, endsAt: "2026-01-01T00:00:00Z" }, now) ?? "", /expiré/);
  assert.match(couponBlockingReason({ ...base, usageLimit: 3, usedCount: 3 }, now) ?? "", /limite/);
  assert.match(couponBlockingReason({ ...base, status: "inactive" }, now) ?? "", /plus actif/);
});

test("livraison : gratuite au-delà du seuil, minimum de commande", () => {
  const rule = { feeXof: 1500, freeOverXof: 30000, minOrderXof: 2000 };
  assert.equal(deliveryFeeFor(10000, rule), 1500);
  assert.equal(deliveryFeeFor(30000, rule), 0);
  assert.throws(() => deliveryFeeFor(1000, rule), MoneyError);
});

test("stock vendable = physique − réservé − endommagé (jamais négatif)", () => {
  assert.equal(sellableQuantity({ onHand: 10, reserved: 3, damaged: 2 }), 5);
  assert.equal(sellableQuantity({ onHand: 1, reserved: 3, damaged: 0 }), 0);
});

test("FEFO : première péremption consommée en premier, lots sans date en dernier", () => {
  const lots = [
    { id: 1, expiryDate: null, quantityRemaining: 10 },
    { id: 2, expiryDate: "2027-03-01", quantityRemaining: 4 },
    { id: 3, expiryDate: "2027-01-15", quantityRemaining: 3 },
  ];
  assert.deepEqual(fefoSort(lots).map((l) => l.id), [3, 2, 1]);
  const res = allocateFefo(lots, 9);
  assert.deepEqual(res.allocations, [
    { lotId: 3, quantity: 3 },
    { lotId: 2, quantity: 4 },
    { lotId: 1, quantity: 2 },
  ]);
  assert.equal(res.shortfall, 0);
  assert.equal(allocateFefo(lots, 30).shortfall, 13);
  assert.equal(isExpired("2026-12-01", "2026-12-26"), true);
  assert.equal(isExpired(null, "2026-12-26"), false);
});
