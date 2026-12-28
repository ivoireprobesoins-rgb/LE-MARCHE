import { test } from "node:test";
import assert from "node:assert/strict";
import { canTransition, assertTransition, InvalidTransitionError, formatOrderNumber, ORDER_NUMBER_PATTERN, commitsStock, releasesStock, formatInvoiceNumber } from "@/lib/rules/orders";
import { validateBlocks, parseEditorText, blocksToEditorText, isSafeHref } from "@/lib/rules/cms";

test("commandes : transitions autorisées uniquement", () => {
  assert.equal(canTransition("draft", "confirmed"), true);
  assert.equal(canTransition("confirmed", "delivered"), false);
  assert.equal(canTransition("delivered", "cancelled"), false);
  assert.throws(() => assertTransition("cancelled", "preparing"), InvalidTransitionError);
  assert.equal(commitsStock("shipped"), true);
  assert.equal(commitsStock("preparing"), false);
  assert.equal(releasesStock("cancelled"), true);
});

test("numéros de commande et de facture", () => {
  let i = 0;
  const seq = () => (i++ * 0.13) % 1;
  const n = formatOrderNumber(new Date("2026-12-26T10:00:00Z"), seq);
  assert.match(n, ORDER_NUMBER_PATTERN);
  assert.ok(n.startsWith("LMC-20261226-"));
  assert.equal(formatInvoiceNumber(2026, 42), "FAC-2026-000042");
});

test("CMS : éditeur balisé vers blocs validés, aucun HTML accepté", () => {
  const blocks = parseEditorText(
    "## Notre engagement\nDes produits frais.\nLigne suivante du même paragraphe.\n\n- Riz\n- Attiéké\n\nQ: Livrez-vous ?\nR: Oui, à Abidjan.\n\n[Commander](/categories)\n\n::produits:riz-et-farines",
  );
  assert.deepEqual(blocks.map((b) => b.type), ["heading", "paragraph", "list", "faq", "button", "productGrid"]);
  assert.equal(validateBlocks(blocks).ok, true);
  // Un paragraphe contenant du HTML reste du texte : il est échappé au rendu React.
  assert.equal(validateBlocks([{ type: "paragraph", text: "<script>alert(1)</script>" }]).ok, true);
  assert.equal(validateBlocks([{ type: "button", label: "x", href: "javascript:alert(1)" }]).ok, false);
  assert.equal(validateBlocks([{ type: "html", html: "<b>x</b>" }]).ok, false);
  assert.equal(isSafeHref("//evil.example"), false);
  assert.equal(isSafeHref("https://lemarchechezmoi.ci/contact"), true);
});

test("CMS : aller-retour éditeur stable", () => {
  const src = "## Titre\n\nTexte court.\n\n- a\n- b\n\n[Lien](/faq)";
  const again = blocksToEditorText(parseEditorText(src));
  assert.equal(again, src.replace("\n\n- a", "\n\n- a"));
});
