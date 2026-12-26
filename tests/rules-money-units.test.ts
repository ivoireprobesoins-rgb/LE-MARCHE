import { test } from "node:test";
import assert from "node:assert/strict";
import { formatXof, percentOf, assertXof } from "@/lib/rules/money";
import { toBaseAmount, convertQuantity, referencePrice, parseUnitCode, UnitError, formatNet } from "@/lib/rules/units";
import { normalizePhone, slugify, normalizeText } from "@/lib/rules/text";

test("montants XOF : entiers uniquement et formatage FCFA", () => {
  assert.throws(() => assertXof(10.5));
  assert.equal(formatXof(12500).replace(/\u202f|\u00a0/g, " "), "12 500 FCFA");
  assert.equal(formatXof(0).replace(/\u00a0/g, " "), "0 FCFA");
});

test("pourcentage arrondi à l'entier le plus proche", () => {
  assert.equal(percentOf(10000, 10), 1000);
  assert.equal(percentOf(12345, 10), 1235); // 1234.5 -> 1235
  assert.throws(() => percentOf(100, 101));
});

test("unités : pas de conversion implicite masse ↔ volume", () => {
  assert.equal(convertQuantity(2, "kg", "g"), 2000);
  assert.equal(convertQuantity(1.5, "L", "ml"), 1500);
  assert.throws(() => convertQuantity(1, "L", "kg"), UnitError);
  assert.deepEqual(toBaseAmount(0.5, "L", "volume"), { dimension: "volume", base: 500 });
  assert.throws(() => toBaseAmount(1, "kg", "volume"), UnitError);
  assert.throws(() => toBaseAmount(0, "kg"), UnitError);
});

test("prix de référence : au kg, au litre ou à la pièce", () => {
  assert.deepEqual(referencePrice(5500, 5000, "mass"), { amount: 1100, unitLabel: "kg" });
  assert.deepEqual(referencePrice(2500, 500, "volume"), { amount: 5000, unitLabel: "L" });
  assert.deepEqual(referencePrice(300, 1, "piece"), { amount: 300, unitLabel: "pièce" });
});

test("alias d'unités et formatage", () => {
  assert.equal(parseUnitCode("Litre"), "L");
  assert.equal(parseUnitCode("pièce"), "piece");
  assert.equal(parseUnitCode("tonne"), null);
  assert.equal(formatNet(0.5, "L"), "0,5 L");
  assert.equal(formatNet(5, "kg"), "5 kg");
});

test("texte : normalisation, slug, téléphone ivoirien", () => {
  assert.equal(normalizeText("Attiéké  FRAIS"), "attieke frais");
  assert.equal(slugify("Fruits de mer & poissons"), "fruits-de-mer-poissons");
  assert.equal(normalizePhone("07 00 11 22 33"), "+2250700112233");
  assert.equal(normalizePhone("+225 0700112233"), "+2250700112233");
  assert.equal(normalizePhone("12345"), null);
});
