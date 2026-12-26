import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lmcm-it-"));
process.env.DATABASE_PATH = path.join(dir, "test.db");
process.env.IMPORT_DIR = path.join(dir, "imports");
process.env.PAYMENTS_SANDBOX_MODE = "true";
process.env.PAYMENT_WEBHOOK_SECRET = "whsec_test_integration";
process.env.SESSION_SECRET = "test-session";

type Mods = Awaited<ReturnType<typeof load>>;
let m: Mods;

async function load() {
  const db = await import("@/lib/db");
  const seed = await import("@/lib/seed-data");
  const catalog = await import("@/lib/data/catalog");
  const cart = await import("@/lib/data/cart");
  const checkout = await import("@/lib/data/checkout");
  const orders = await import("@/lib/data/orders");
  const inventory = await import("@/lib/data/inventory");
  const payments = await import("@/lib/data/payments");
  const users = await import("@/lib/data/users");
  const cms = await import("@/lib/data/cms");
  const assistant = await import("@/lib/data/assistant");
  const imports = await import("@/lib/data/imports");
  const delivery = await import("@/lib/data/delivery");
  return { db, seed, catalog, cart, checkout, orders, inventory, payments, users, cms, assistant, imports, delivery };
}

let slotCursor = 0;
const abidjanHome = () => {
  const zone = m.db.one<{ id: number }>("SELECT id FROM delivery_zones WHERE city = 'Abidjan'")!.id;
  const method = m.db.one<{ id: number }>("SELECT id FROM delivery_methods WHERE code = 'home'")!.id;
  const slots = m.delivery.availableSlots(zone, method);
  const slot = slots[slotCursor++ % slots.length].id;
  return { zoneId: zone, deliveryMethodCode: "home", paymentMethodCode: "cash_on_delivery", slotId: slot };
};
const contact = { fullName: "Awa Koné", phone: "0700112233", email: "awa@example.ci" };
const address = { recipient: "Awa Koné", phone: "0700112233", city: "Abidjan", district: "Cocody", addressLine: "Rue des Jardins, villa 4" };
const variantId = (sku: string) => m.db.one<{ id: number }>("SELECT id FROM product_variants WHERE sku = ?", sku)!.id;
const sellable = (sku: string) =>
  m.db.one<{ s: number }>(
    "SELECT COALESCE(SUM(MAX(0, on_hand - reserved - damaged)),0) AS s FROM inventory_items WHERE variant_id = ?",
    variantId(sku),
  )!.s;
const onHand = (sku: string) => m.db.one<{ s: number }>("SELECT COALESCE(SUM(on_hand),0) AS s FROM inventory_items WHERE variant_id = ?", variantId(sku))!.s;
const reserved = (sku: string) => m.db.one<{ s: number }>("SELECT COALESCE(SUM(reserved),0) AS s FROM inventory_items WHERE variant_id = ?", variantId(sku))!.s;
const admin = () => m.db.one<{ id: number }>("SELECT id FROM users WHERE email = 'admin@lemarchechezmoi.ci'")!.id;

before(async () => {
  m = await load();
  await m.seed.seedDatabase(m.db.getDb(), { demoAccounts: true, demoCatalog: true });
});

test("seed : référentiel complet et idempotent", async () => {
  assert.equal(m.db.one<{ n: number }>("SELECT COUNT(*) AS n FROM categories")!.n, 48);
  const again = await m.seed.seedDatabase(m.db.getDb(), { demoAccounts: true, demoCatalog: true });
  assert.match(String(again.referentiel), /déjà initialisé/);
  assert.equal(m.db.one<{ n: number }>("SELECT COUNT(*) AS n FROM users WHERE email = 'admin@lemarchechezmoi.ci'")!.n, 1);
});

test("catalogue : recherche tolérante aux accents et aux synonymes locaux", () => {
  const byAccent = m.catalog.listProducts({ q: "attieke" });
  assert.ok(byAccent.items.some((p) => p.slug === "attieke-frais"), "attiéké sans accent doit trouver le produit");
  const byLocal = m.catalog.listProducts({ q: "placali" });
  assert.ok(byLocal.items.some((p) => p.slug === "attieke-frais"), "synonyme local (placali)");
  const hidden = m.catalog.listProducts({ q: "gibier" });
  assert.equal(hidden.total, 0, "produit en attente de validation non publié");
});

test("fiche produit : prix de référence au litre et promotion", () => {
  const p = m.catalog.getProductBySlug("huile-de-palme-rouge")!;
  assert.equal(p.variants.length, 4);
  const v3 = p.variants.find((v) => v.sku === "HPR-3L")!;
  assert.equal(v3.effectivePriceXof, 7500);
  assert.equal(v3.referencePriceXof, 2500);
  assert.equal(v3.referenceUnit, "L");
  const v05 = p.variants.find((v) => v.sku === "HPR-05L")!;
  assert.equal(v05.referencePriceXof, 3000);
});

test("panier invité → commande contre remboursement : prix recalculés, stock réservé puis sorti", () => {
  const before = sellable("RIZ-PARF-5KG");
  const res = m.cart.addToCart({ userId: null, guestToken: null }, variantId("RIZ-PARF-5KG"), 2);
  assert.ok(res.newGuestToken);
  const owner = { userId: null, guestToken: res.newGuestToken! };
  m.cart.addToCart(owner, variantId("ATT-500G"), 1);
  const quote = m.checkout.quoteCheckout(owner, { ...abidjanHome(), couponCode: "BIENVENUE10" });
  assert.equal(quote.quote.subtotal, 5500 * 2 + 1000);
  assert.equal(quote.quote.discountTotal, 1200); // 10 % de 12 000
  assert.equal(quote.quote.deliveryFee, 1500);
  assert.equal(quote.quote.grandTotal, 12000 - 1200 + 1500);

  const placed = m.checkout.placeOrder(owner, {
    checkout: { ...abidjanHome(), couponCode: "BIENVENUE10" },
    contact,
    address,
    userId: null,
    idempotencyKey: "idem-test-1",
  });
  assert.equal(placed.status, "confirmed");
  assert.match(placed.orderNumber, /^LMC-\d{8}-/);
  assert.equal(sellable("RIZ-PARF-5KG"), before - 2, "stock réservé à la commande");
  assert.equal(m.cart.cartCount(owner), 0, "panier vidé");

  const again = m.checkout.placeOrder(owner, { checkout: { ...abidjanHome() }, contact, address, userId: null, idempotencyKey: "idem-test-1" });
  assert.equal(again.alreadyPlaced, true, "idempotence : pas de double commande");
  assert.equal(again.orderNumber, placed.orderNumber);

  const order = m.orders.getOrderByNumber(placed.orderNumber)!;
  assert.ok(m.orders.getInvoice(order.id)?.invoice_number.startsWith("FAC-"), "facture émise à la confirmation");

  m.orders.transitionOrder(admin(), order.id, "preparing");
  m.orders.transitionOrder(admin(), order.id, "ready");
  m.orders.transitionOrder(admin(), order.id, "shipped");
  const shipped = m.orders.getOrderById(order.id)!;
  assert.equal(shipped.stock_committed, 1);
  assert.equal(onHand("RIZ-PARF-5KG") >= 0, true);
  assert.throws(() => m.orders.transitionOrder(admin(), order.id, "preparing"), /Transition interdite/);
  m.orders.transitionOrder(admin(), order.id, "delivered");
  assert.equal(m.orders.getOrderById(order.id)!.payment_status, "paid", "COD encaissé à la livraison");
});

test("annulation : la réservation est libérée", () => {
  const owner = { userId: null, guestToken: null as string | null };
  const res = m.cart.addToCart(owner, variantId("PLA-1KG"), 3);
  const o2 = { userId: null, guestToken: res.newGuestToken! };
  const before = sellable("PLA-1KG");
  const placed = m.checkout.placeOrder(o2, { checkout: abidjanHome(), contact, address, userId: null });
  assert.equal(sellable("PLA-1KG"), before - 3);
  m.orders.transitionOrder(admin(), m.orders.getOrderByNumber(placed.orderNumber)!.id, "cancelled", "Client absent");
  assert.equal(sellable("PLA-1KG"), before);
  assert.equal(reserved("PLA-1KG"), 0);
});

test("stock insuffisant : refus à l'ajout au panier", () => {
  assert.throws(() => m.cart.addToCart({ userId: null, guestToken: null }, variantId("GIN-500G"), 99), /Stock insuffisant|Quantité maximale/);
});

test("paiement en ligne : confirmation uniquement par notification signée, idempotente, montant vérifié", () => {
  const res = m.cart.addToCart({ userId: null, guestToken: null }, variantId("HPR-1L"), 2);
  const owner = { userId: null, guestToken: res.newGuestToken! };
  const placed = m.checkout.placeOrder(owner, {
    checkout: { ...abidjanHome(), paymentMethodCode: "sandbox_mobile_money" },
    contact,
    address,
    userId: null,
  });
  assert.equal(placed.status, "pending_payment");
  assert.ok(placed.paymentRedirect?.startsWith("/paiement/simulation/sbx_"));
  const ref = placed.paymentRedirect!.split("/").pop()!;
  const order = m.orders.getOrderByNumber(placed.orderNumber)!;
  assert.equal(m.orders.getOrderById(order.id)!.status, "pending_payment", "un retour navigateur ne confirme rien");

  const body = JSON.stringify({ id: "evt_bad", type: "payment.succeeded", reference: ref, amount: 1, currency: "XOF" });
  const forged = m.payments.processWebhook({ provider: "sandbox", rawBody: body, timestamp: String(Math.floor(Date.now() / 1000)), signature: "00".repeat(32) });
  assert.equal(forged.status, 401, "signature falsifiée refusée");

  const ok = m.payments.simulateSandboxOutcome(ref, "success");
  assert.equal(ok.status, 200);
  assert.equal(ok.outcome, "processed");
  const paidOrder = m.orders.getOrderById(order.id)!;
  assert.equal(paidOrder.status, "confirmed");
  assert.equal(paidOrder.payment_status, "paid");
  const dup = m.payments.simulateSandboxOutcome(ref, "success");
  assert.equal(dup.status, 409, "paiement déjà traité");
});

test("paiement en échec et réservation expirée : stock libéré", () => {
  const res = m.cart.addToCart({ userId: null, guestToken: null }, variantId("EAU-15L"), 4);
  const owner = { userId: null, guestToken: res.newGuestToken! };
  const before = sellable("EAU-15L");
  const placed = m.checkout.placeOrder(owner, { checkout: { ...abidjanHome(), paymentMethodCode: "sandbox_mobile_money" }, contact, address, userId: null });
  assert.equal(sellable("EAU-15L"), before - 4);
  const ref = placed.paymentRedirect!.split("/").pop()!;
  const failed = m.payments.simulateSandboxOutcome(ref, "failure");
  assert.equal(failed.outcome, "processed");
  m.db.run("UPDATE orders SET reservation_expires_at = ? WHERE order_number = ?", "2000-01-01T00:00:00.000Z", placed.orderNumber);
  assert.equal(m.orders.expireUnpaidOrders(), 1);
  assert.equal(m.orders.getOrderByNumber(placed.orderNumber)!.status, "cancelled");
  assert.equal(sellable("EAU-15L"), before);
});

test("autorisations : un client ne peut pas se connecter à l'administration", async () => {
  await assert.rejects(m.users.login({ email: "client@lemarchechezmoi.ci", password: "Client@2026!", staffOnly: true }));
  const staff = await m.users.login({ email: "admin@lemarchechezmoi.ci", password: "Admin@2026!", staffOnly: true });
  const user = m.users.getSessionUser(staff.token);
  assert.ok(user?.permissions.has("catalog.manage"));
  assert.equal(m.users.getSessionUser("jeton-invalide"), null);
  m.users.logout(staff.token);
  assert.equal(m.users.getSessionUser(staff.token), null, "session révoquée");
});

test("CMS : brouillon invisible, publication, restauration sans perte d'historique", () => {
  const pageId = m.db.one<{ id: number }>("SELECT id FROM pages WHERE slug = 'a-propos'")!.id;
  const v1 = m.db.one<{ published_version_id: number }>("SELECT published_version_id FROM pages WHERE id = ?", pageId)!.published_version_id;
  const draft = m.cms.saveDraft(admin(), pageId, { title: "À propos (nouveau)", blocks: [{ type: "paragraph", text: "Texte modifié." }] });
  assert.equal(m.cms.getPublishedPage("a-propos")!.title, "À propos", "le public voit toujours la version publiée");
  m.cms.publishVersion(admin(), pageId, draft);
  assert.equal(m.cms.getPublishedPage("a-propos")!.title, "À propos (nouveau)");
  m.cms.restoreVersion(admin(), pageId, v1);
  const versions = m.cms.listVersions(pageId);
  assert.ok(versions.length >= 3, "restauration = nouvelle version, historique conservé");
  assert.throws(() => m.cms.saveDraft(admin(), pageId, { title: "x", blocks: [{ type: "html", html: "<script>" }] }), /Contenu invalide/);
});

test("import catalogue : aperçu, rejets, commit transactionnel et reprise sans doublon", () => {
  const csv = [
    "product_slug;product_name;category_slug;variant_sku;unit_type;net_value;net_unit;price_xof;stock_quantity;barcode;aliases",
    "sel-marin;Sel marin;sauces-et-condiments;SEL-1KG;mass;1;kg;300;20;;sel de mer",
    "sel-marin;Sel marin;sauces-et-condiments;SEL-500G;mass;500;g;200;10;;sel de mer",
    "mauvais;Mauvais;categorie-inexistante;MAU-1;mass;1;kg;100;;;",
    "huile-x;Huile X;huiles-vegetales;HPR-1L;volume;1;L;2800;;;",
  ].join("\n");
  const job = m.imports.validateImportFile(admin(), "catalogue.csv", Buffer.from(csv, "utf8"));
  assert.equal(job.report.acceptedRows, 2);
  assert.equal(job.report.rejectedRows, 2);
  assert.equal(job.report.createCount, 2);
  assert.throws(() => m.imports.commitImportJob(admin(), job.jobId, { publishValid: true }), /rejetée/);

  const good = [
    "product_slug;product_name;category_slug;variant_sku;unit_type;net_value;net_unit;price_xof;stock_quantity;aliases",
    "sel-marin;Sel marin;sauces-et-condiments;SEL-1KG;mass;1;kg;300;20;sel de mer",
    "sel-marin;Sel marin;sauces-et-condiments;SEL-500G;mass;500;g;200;10;sel de mer",
  ].join("\n");
  const j2 = m.imports.validateImportFile(admin(), "sel.csv", Buffer.from(good, "utf8"));
  assert.equal(j2.report.acceptedRows, 2);
  const res = m.imports.commitImportJob(admin(), j2.jobId, { publishValid: true });
  assert.equal(res.created, 2);
  assert.equal(m.catalog.listProducts({ q: "sel de mer" }).total, 1, "produit publié après import");
  assert.equal(sellable("SEL-1KG"), 20, "stock initial importé");
  assert.throws(() => m.imports.commitImportJob(admin(), j2.jobId, { publishValid: true }), /déjà été appliqué/);

  // Reprise : même fichier, nouvel aperçu → mises à jour, aucun doublon
  const j3 = m.imports.validateImportFile(admin(), "sel-bis.csv", Buffer.from(good, "utf8"));
  assert.equal(j3.report.updateCount, 2);
  assert.equal(j3.report.createCount, 0);
  const res3 = m.imports.commitImportJob(admin(), j3.jobId, { publishValid: true });
  assert.equal(res3.created, 0);
  assert.equal(m.db.one<{ n: number }>("SELECT COUNT(*) AS n FROM product_variants WHERE sku LIKE 'SEL-%'")!.n, 2);
  assert.equal(sellable("SEL-1KG"), 20, "stock inchangé si la quantité est identique");
});

test("assistant : aucun ajout sans confirmation, données réelles", () => {
  const { sessionId, newAnonymousToken } = m.assistant.openAssistantSession({ userId: null, guestToken: null, anonymousToken: null });
  assert.ok(newAnonymousToken);
  const r1 = m.assistant.handleMessage(sessionId, "Je veux un budget de 10000 FCFA pour mes courses", { userId: null });
  assert.equal(r1.parsed.intent, "build_budget_cart");
  assert.ok(r1.reply.proposal, "une proposition est présentée");
  const cartBefore = m.cart.cartCount({ userId: null, guestToken: null });
  assert.equal(cartBefore, 0);
  // Sans confirmation, rien dans le panier : la proposition reste en attente
  const pending = m.db.one<{ status: string }>("SELECT status FROM assistant_proposals WHERE id = ?", r1.reply.proposal!.id)!;
  assert.equal(pending.status, "pending");
  const confirmed = m.assistant.confirmCartProposal(sessionId, r1.reply.proposal!.id, { userId: null, guestToken: null });
  assert.equal(confirmed.added, r1.reply.proposal!.items.length);
  assert.ok(confirmed.newGuestToken, "un panier invité est créé après confirmation");
  assert.throws(() => m.assistant.confirmCartProposal(sessionId, r1.reply.proposal!.id, { userId: null, guestToken: null }), /plus valable/);
  const r2 = m.assistant.handleMessage(sessionId, "Quels sont les frais de livraison ?", { userId: null });
  assert.match(r2.reply.text, /1500 FCFA/);
  const r3 = m.assistant.handleMessage(sessionId, "Où en est ma commande LMC-20260101-ABCDE ?", { userId: null });
  assert.match(r3.reply.text, /Connectez-vous|Suivi/);
});

test("livraison : créneaux disponibles et réservés puis libérés", () => {
  const zone = m.db.one<{ id: number }>("SELECT id FROM delivery_zones WHERE city = 'Abidjan'")!.id;
  const method = m.db.one<{ id: number }>("SELECT id FROM delivery_methods WHERE code = 'home'")!.id;
  const slots = m.delivery.availableSlots(zone, method);
  assert.ok(slots.length > 0);
  const slot = slots[slots.length - 1].id;
  const res = m.cart.addToCart({ userId: null, guestToken: null }, variantId("BIS-250G"), 1);
  const owner = { userId: null, guestToken: res.newGuestToken! };
  const placed = m.checkout.placeOrder(owner, { checkout: { ...abidjanHome(), slotId: slot }, contact, address, userId: null });
  void slot;
  const order = m.orders.getOrderByNumber(placed.orderNumber)!;
  assert.equal(m.db.one<{ r: number }>("SELECT reserved_capacity AS r FROM delivery_slots WHERE id = ?", slot)!.r, 1);
  m.orders.transitionOrder(admin(), order.id, "cancelled");
  assert.equal(m.db.one<{ r: number }>("SELECT reserved_capacity AS r FROM delivery_slots WHERE id = ?", slot)!.r, 0);
});

test("zones inactives : Korhogo refusée tant que la logistique n'est pas confirmée", () => {
  const korhogo = m.db.one<{ id: number }>("SELECT id FROM delivery_zones WHERE city = 'Korhogo'")!.id;
  const res = m.cart.addToCart({ userId: null, guestToken: null }, variantId("ATT-1KG"), 1);
  const owner = { userId: null, guestToken: res.newGuestToken! };
  assert.throws(() => m.checkout.quoteCheckout(owner, { zoneId: korhogo, deliveryMethodCode: "home", paymentMethodCode: "cash_on_delivery" }), /pas disponible/);
});
