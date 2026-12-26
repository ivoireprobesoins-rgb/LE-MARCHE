import { test } from "node:test";
import assert from "node:assert/strict";
import { passwordPolicyErrors, redactForAudit, RateLimiter, hashToken, newOpaqueToken } from "@/lib/rules/security";
import { parseMessage, extractBudget, buildBudgetSelection, extractOrderNumber } from "@/lib/rules/assistant";
import { permissionsForRoles, hasPermission } from "@/lib/rules/rbac";
import { parseDelimited, tableToRecords, validateRecords, importTemplateCsv, type ImportContext } from "@/lib/rules/import-catalog";

test("mots de passe : politique minimale et audit sans secrets", () => {
  assert.deepEqual(passwordPolicyErrors("Admin@2026!"), []);
  assert.ok(passwordPolicyErrors("court").length > 0);
  assert.deepEqual(redactForAudit({ email: "a@b.ci", password: "x", nested: { sessionToken: "t" } }), {
    email: "a@b.ci",
    password: "[masqué]",
    nested: { sessionToken: "[masqué]" },
  });
  assert.notEqual(hashToken("abc"), "abc");
  assert.ok(newOpaqueToken().length >= 40);
});

test("limiteur de débit : blocage après la limite puis réinitialisation", () => {
  const rl = new RateLimiter(2, 1000);
  assert.equal(rl.consume("ip", 0), true);
  assert.equal(rl.consume("ip", 1), true);
  assert.equal(rl.consume("ip", 2), false);
  assert.equal(rl.consume("ip", 1500), true);
});

test("RBAC : rôles et permissions effectives", () => {
  const content = permissionsForRoles(["content_manager"]);
  assert.equal(hasPermission(content, "cms.publish"), true);
  assert.equal(hasPermission(content, "stock.manage"), false);
  const accountant = permissionsForRoles(["accountant"]);
  assert.equal(hasPermission(accountant, "refunds.manage"), false);
  const sa = permissionsForRoles(["super_admin"]);
  assert.equal(hasPermission(sa, "roles.manage"), true);
  assert.equal(permissionsForRoles(["customer"]).size, 0);
});

test("assistant : intentions et budget, sans invention", () => {
  assert.equal(extractBudget("J'ai 15 000 FCFA"), 15000);
  assert.equal(extractOrderNumber("suivi LMC-20261226-ABCDE svp"), "LMC-20261226-ABCDE");
  assert.equal(parseMessage("Je cherche de l'attiéké").intent, "search_products");
  assert.equal(parseMessage("Bonjour").intent, "greeting");
  assert.equal(parseMessage("Ajoute le riz au panier").intent, "request_add_to_cart");
  assert.equal(parseMessage("Mon budget est de 10000 FCFA pour mes courses").intent, "build_budget_cart");
  assert.equal(parseMessage("Quels sont les frais de livraison ?").intent, "explain_delivery");
  assert.equal(parseMessage("Je veux une réclamation").intent, "complaint_handoff");
  const sel = buildBudgetSelection(
    [
      { id: 1, unitPriceXof: 5000, referenceCost: 1000 },
      { id: 2, unitPriceXof: 2000, referenceCost: 2000 },
      { id: 3, unitPriceXof: 9000, referenceCost: 3000 },
    ],
    8000,
  );
  assert.deepEqual(sel.picked.map((p) => p.id), [1, 2]);
  assert.equal(sel.total, 7000);
});

const ctx: ImportContext = {
  existingSkus: new Map([["EXIST-1", { productSlug: "huile-palme" }]]),
  existingBarcodes: new Map([["3000000000017", "EXIST-1"]]),
  categorySlugs: new Set(["riz-et-farines", "huiles-vegetales"]),
};

function run(csv: string) {
  const { records, errors } = tableToRecords(parseDelimited(csv));
  const res = validateRecords(records, ctx);
  return { ...res, headerErrors: errors.filter((e) => e.line === 1 && e.message.startsWith("colonne obligatoire")) };
}

test("import CSV : modèle valide et parsing avec guillemets", () => {
  const r = run(importTemplateCsv());
  assert.equal(r.report.acceptedRows, 1);
  assert.equal(r.rows[0].baseAmount, 5000);
  assert.equal(r.rows[0].action, "create");
  const quoted = parseDelimited('a,b\n"x, ""y""",2\n');
  assert.equal(quoted[1][0], 'x, "y"');
});

test("import : rejets par ligne (unité, prix, catégorie, doublons, code-barres)", () => {
  const csv = [
    "product_slug;product_name;category_slug;variant_sku;unit_type;net_value;net_unit;price_xof;barcode;sale_price_xof;stock_quantity",
    "riz-a;Riz A;riz-et-farines;RZ-1;mass;5;kg;5000;;;10",
    "riz-b;Riz B;inconnue;RZ-2;mass;5;kg;5000;;;10",
    "huile;Huile;huiles-vegetales;HU-1;volume;1;kg;3000;;;4",
    "huile2;Huile 2;huiles-vegetales;HU-2;volume;1;L;-3;;;4",
    "riz-a;Riz A;riz-et-farines;RZ-1;mass;5;kg;5000;;;10",
    "riz-c;Riz C;riz-et-farines;RZ-3;mass;1;kg;3000.5;3000000000017;;2",
    "huile3;Huile 3;huiles-vegetales;EXIST-1;volume;1;L;3000;;;2",
    "riz-d;Riz D;riz-et-farines;RZ-4;mass;1;kg;3000;;3500;2",
  ].join("\n");
  const r = run(csv);
  assert.equal(r.report.acceptedRows, 1);
  assert.equal(r.report.rejectedRows, 7);
  const messages = r.report.rejected.flatMap((x) => x.errors.map((e) => e.message)).join(" | ");
  assert.match(messages, /catégorie inconnue/);
  assert.match(messages, /incohérente|pas de conversion|ne correspond/);
  assert.match(messages, /prix invalide/);
  assert.match(messages, /SKU en double/);
  assert.match(messages, /code-barres déjà utilisé/);
  assert.match(messages, /appartient déjà/);
  assert.match(messages, /dépasse le prix normal/);
});

test("import : colonnes obligatoires absentes détectées", () => {
  const r = run("product_slug;product_name\nriz;Riz\n");
  assert.ok(r.headerErrors.length >= 5);
});
