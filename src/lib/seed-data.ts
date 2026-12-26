import type { DatabaseSync } from "node:sqlite";
import { one, run, nowIso } from "./db";
import { slugify } from "./rules/text";
import { parseEditorText } from "./rules/cms";
import { createStaffUser, registerCustomer } from "./data/users";
import { createCategory, createProduct, addVariant, setProductStatus } from "./data/catalog";
import { receiveStock } from "./data/inventory";
import { saveSynonym, saveAssistantSettings } from "./data/assistant";
import { createPage, saveDraft, publishVersion, saveBanner } from "./data/cms";
import { DEFAULT_SITE, DEFAULT_MENU, setSetting } from "./data/settings";

/** Les 48 familles de catégories du PRD (§6.1), dans leur ordre de présentation. */
export const CATEGORY_FAMILIES = [
  "Fruits", "Légumes", "Tubercules et racines", "Céréales", "Légumineuses", "Fruits sauvages", "Noix et graines",
  "Épices et aromates", "Champignons comestibles", "Huiles végétales", "Viandes", "Volailles", "Poissons", "Fruits de mer",
  "Produits laitiers", "Œufs", "Conserves alimentaires", "Produits surgelés", "Produits secs", "Pâtes alimentaires",
  "Riz et farines", "Sauces et condiments", "Produits sucrés", "Biscuits et gâteaux", "Chocolats et confiseries",
  "Pain et pâtisserie", "Boissons et jus", "Eaux minérales et eaux de source", "Boissons gazeuses", "Boissons énergisantes",
  "Cafés et thés", "Produits pour bébés", "Produits d'entretien", "Hygiène corporelle", "Beauté et cosmétiques",
  "Produits sanitaires", "Produits ménagers", "Vaisselle et ustensiles", "Équipements de cuisine", "Fournitures scolaires",
  "Fournitures de bureau", "Électronique et accessoires", "Vêtements et accessoires", "Articles de maison",
  "Bricolage et quincaillerie", "Produits pour animaux", "Produits agricoles", "Produits traditionnels africains",
];

const SYSTEM_EMAIL = "systeme@lemarchechezmoi.local";

const DEMO_ACCOUNTS = [
  { email: "admin@lemarchechezmoi.ci", name: "Super administrateur", password: "Admin@2026!", roles: ["super_admin"] },
  { email: "contenu@lemarchechezmoi.ci", name: "Responsable contenu", password: "Contenu@2026!", roles: ["content_manager"] },
  { email: "stock@lemarchechezmoi.ci", name: "Gestionnaire produits / stock", password: "Stock@2026!", roles: ["product_manager"] },
];
const DEMO_CUSTOMER = { email: "client@lemarchechezmoi.ci", name: "Client de démonstration", password: "Client@2026!" };

type DemoVariant = { sku: string; label: string; net: number; unit: "g" | "kg" | "ml" | "cl" | "L" | "piece"; price: number; sale?: number; pkg: string; stock: number; expiry?: string };
type DemoProduct = { name: string; category: string; type: "local" | "imported"; aliases: string; description: string; status: "published" | "pending_validation"; variants: DemoVariant[] };

/** Produits de démonstration : prix et stocks FICTIFS, à remplacer par le catalogue validé. */
const DEMO_PRODUCTS: DemoProduct[] = [
  {
    name: "Riz parfumé local", category: "Riz et farines", type: "local", aliases: "riz parfume local riz local", status: "published",
    description: "Riz parfumé de producteurs locaux. [Donnée de démonstration]",
    variants: [
      { sku: "RIZ-PARF-5KG", label: "Sac 5 kg", net: 5, unit: "kg", price: 5500, pkg: "sac", stock: 40 },
      { sku: "RIZ-PARF-25KG", label: "Sac 25 kg", net: 25, unit: "kg", price: 25000, sale: 24000, pkg: "sac", stock: 10 },
    ],
  },
  {
    name: "Attiéké frais", category: "Produits traditionnels africains", type: "local", aliases: "attieke atieke placali semoule manioc", status: "published",
    description: "Semoule de manioc fraîche, à conserver au froid. [Donnée de démonstration]",
    variants: [
      { sku: "ATT-500G", label: "Barquette 500 g", net: 500, unit: "g", price: 1000, pkg: "barquette", stock: 30, expiry: "2026-12-31" },
      { sku: "ATT-1KG", label: "Sachet 1 kg", net: 1, unit: "kg", price: 1800, pkg: "sachet", stock: 20, expiry: "2027-01-10" },
    ],
  },
  {
    name: "Bissap séché (fleurs d'hibiscus)", category: "Produits traditionnels africains", type: "local", aliases: "bissap oseille hibiscus", status: "published",
    description: "Fleurs d'hibiscus séchées pour boisson. [Donnée de démonstration]",
    variants: [{ sku: "BIS-250G", label: "Sachet 250 g", net: 250, unit: "g", price: 1200, sale: 1000, pkg: "sachet", stock: 25, expiry: "2027-06-30" }],
  },
  {
    name: "Gingembre frais", category: "Épices et aromates", type: "local", aliases: "gnamankoudji gingembre", status: "published",
    description: "Gingembre frais. [Donnée de démonstration]",
    variants: [{ sku: "GIN-500G", label: "Botte 500 g", net: 500, unit: "g", price: 1500, pkg: "botte", stock: 15, expiry: "2027-01-05" }],
  },
  {
    name: "Plantain mûr", category: "Fruits", type: "local", aliases: "banane plantain alloco foutou", status: "published",
    description: "Banane plantain. [Donnée de démonstration]",
    variants: [{ sku: "PLA-1KG", label: "Lot 1 kg", net: 1, unit: "kg", price: 1200, pkg: "sac", stock: 35, expiry: "2027-01-03" }],
  },
  {
    name: "Igname (variété florido)", category: "Tubercules et racines", type: "local", aliases: "igname ignames", status: "published",
    description: "Igname fraîche. [Donnée de démonstration]",
    variants: [{ sku: "IGN-1KG", label: "1 kg", net: 1, unit: "kg", price: 1500, pkg: "sac", stock: 22, expiry: "2027-01-20" }],
  },
  {
    name: "Huile de palme rouge", category: "Huiles végétales", type: "local", aliases: "huile palme rouge huile de palme", status: "published",
    description: "Huile de palme rouge. Chaque format a son propre prix. [Donnée de démonstration]",
    variants: [
      { sku: "HPR-05L", label: "0,5 L", net: 0.5, unit: "L", price: 1500, pkg: "bouteille", stock: 30 },
      { sku: "HPR-1L", label: "1 L", net: 1, unit: "L", price: 2800, pkg: "bouteille", stock: 30 },
      { sku: "HPR-3L", label: "3 L", net: 3, unit: "L", price: 8000, sale: 7500, pkg: "bidon", stock: 12 },
      { sku: "HPR-5L", label: "5 L", net: 5, unit: "L", price: 12500, pkg: "bidon", stock: 8 },
    ],
  },
  {
    name: "Eau minérale de source 1,5 L", category: "Eaux minérales et eaux de source", type: "imported", aliases: "eau minerale eau de source", status: "published",
    description: "Eau de source en bouteille. [Donnée de démonstration]",
    variants: [{ sku: "EAU-15L", label: "Bouteille 1,5 L", net: 1.5, unit: "L", price: 500, pkg: "bouteille", stock: 60 }],
  },
  {
    name: "Viande de gibier (exemple à valider)", category: "Viandes", type: "local", aliases: "gibier viande de brousse", status: "pending_validation",
    description: "Exemple de produit réglementé : non publiable tant que sa conformité n'est pas validée.",
    variants: [{ sku: "GIB-500G", label: "500 g", net: 500, unit: "g", price: 4000, pkg: "barquette", stock: 0 }],
  },
];

const SYNONYMS: [string, string[]][] = [
  ["attieke", ["atieke", "placali", "semoule de manioc"]],
  ["bissap", ["oseille", "hibiscus", "gnamankoudji"]],
  ["gnamankoudji", ["gingembre"]],
  ["alloco", ["plantain", "banane plantain", "banane frite"]],
  ["foutou", ["banane plantain", "plantain"]],
  ["garba", ["attieke", "thon"]],
  ["kedjenou", ["poulet", "volaille"]],
  ["riz", ["riz parfume", "riz local"]],
];

const CMS_PAGES: { slug: string; title: string; text: string }[] = [
  {
    slug: "a-propos",
    title: "À propos",
    text: "## Notre mission\nLE MARCHÉ CHEZ MOI rapproche les familles ivoiriennes des produits du terroir et de la grande consommation.\n\n- Produits frais et secs, vérifiés avant publication\n- Prix transparents, prix au kilo ou au litre affichés\n- Paiement sécurisé et livraison suivie",
  },
  {
    slug: "faq",
    title: "Questions fréquentes",
    text: "Q: Comment passer commande ?\nR: Ajoutez des produits au panier, puis validez avec votre adresse et un créneau disponible.\nQ: Quels moyens de paiement ?\nR: Les moyens affichés au moment de la commande sont ceux réellement activés pour votre zone.\nQ: Comment suivre ma commande ?\nR: Depuis la page Suivi de commande avec votre numéro et votre téléphone, ou depuis votre compte.",
  },
  {
    slug: "contact",
    title: "Contact",
    text: "Notre service client vous répond du lundi au samedi.\n\n- Téléphone : à compléter par l'exploitant\n- E-mail : contact@lemarchechezmoi.ci\n- Adresse : à compléter\n\n[Poser une question à l'assistant](/catalogue)",
  },
  {
    slug: "livraison-retours",
    title: "Livraison et retours",
    text: "## Livraison\nLivraison à domicile dans les zones activées, ou retrait en magasin. Les frais et créneaux sont affichés avant validation.\n\n## Retours\nLes produits frais ne sont pas repris une fois livrés, sauf non-conformité constatée à la livraison.",
  },
  {
    slug: "cgv",
    title: "Conditions générales de vente",
    text: "## Texte provisoire\nCe document est un modèle provisoire. Il doit être validé juridiquement avant mise en ligne.\n\n- Prix exprimés en FCFA\n- Commande confirmée après paiement ou à la livraison selon le mode choisi",
  },
  {
    slug: "confidentialite",
    title: "Politique de confidentialité",
    text: "## Texte provisoire\nNous collectons le minimum de données nécessaire à la commande et à la livraison. Ce texte doit être validé avant mise en ligne.\n\n- Mots de passe jamais stockés en clair\n- Aucune donnée de carte bancaire n'est conservée",
  },
];

function idOf(sql: string, ...params: (string | number)[]): number {
  const row = one<{ id: number }>(sql, ...params);
  if (!row) throw new Error(`Élément introuvable pour l'initialisation : ${sql}`);
  return row.id;
}

/** Utilisateur système : acteur des écritures automatiques, ne peut pas se connecter. */
function ensureSystemUser(): number {
  const existing = one<{ id: number }>("SELECT id FROM users WHERE email = ?", SYSTEM_EMAIL);
  if (existing) return existing.id;
  const now = nowIso();
  return run(
    "INSERT INTO users (email, full_name, password_hash, status, is_staff, created_at, updated_at) VALUES (?, 'Système', '!', 'suspended', 1, ?, ?)",
    SYSTEM_EMAIL,
    now,
    now,
  ).lastId;
}

export async function seedDatabase(_db: DatabaseSync, opts: { demoAccounts: boolean; demoCatalog: boolean }) {
  const report: Record<string, number | string> = {};
  const system = ensureSystemUser();

  if (opts.demoAccounts) {
    let created = 0;
    for (const a of DEMO_ACCOUNTS) {
      if (one("SELECT id FROM users WHERE email = ?", a.email)) continue;
      await createStaffUser(system, { email: a.email, fullName: a.name, password: a.password, roles: a.roles });
      created++;
    }
    if (!one("SELECT id FROM users WHERE email = ?", DEMO_CUSTOMER.email)) {
      await registerCustomer({ email: DEMO_CUSTOMER.email, fullName: DEMO_CUSTOMER.name, password: DEMO_CUSTOMER.password, phone: "+2250700000000" });
      created++;
    }
    report.comptesDemo = created;
  }

  if ((one<{ n: number }>("SELECT COUNT(*) AS n FROM categories")?.n ?? 0) > 0) {
    report.referentiel = "déjà initialisé (rien n'a été modifié)";
    return report;
  }

  CATEGORY_FAMILIES.forEach((label, i) => createCategory(system, { name: label, slug: slugify(label), sortOrder: i + 1 }));
  report.categories = CATEGORY_FAMILIES.length;

  run("INSERT INTO stores (name, code, address, is_pickup_point, status) VALUES ('Magasin Cocody (retrait)', 'ABJ-COC', 'Cocody, Abidjan (adresse à compléter)', 1, 'active')");
  run("INSERT INTO warehouses (store_id, name, code, status) VALUES (?, 'Entrepôt Abidjan', 'ABJ-01', 'active')", idOf("SELECT id FROM stores WHERE code = 'ABJ-COC'"));
  run("INSERT INTO suppliers (name, status) VALUES ('Fournisseur de démonstration', 'active')");

  // Zones : seule Abidjan est active. Les autres villes restent inactives tant que la logistique n'est pas confirmée (PRD §10).
  run("INSERT INTO delivery_zones (country_code, city, label, status) VALUES ('CI', 'Abidjan', 'Abidjan', 'active')");
  for (const city of ["Yamoussoukro", "Bouaké", "Daloa", "San Pedro", "Korhogo"]) {
    run("INSERT INTO delivery_zones (country_code, city, label, status) VALUES ('CI', ?, ?, 'inactive')", city, `${city} (en attente de validation logistique)`);
  }
  run("INSERT INTO delivery_methods (code, label, mode, status) VALUES ('home', 'Livraison à domicile', 'home', 'active')");
  run("INSERT INTO delivery_methods (code, label, mode, status) VALUES ('pickup', 'Retrait en magasin', 'pickup', 'active')");
  run("INSERT INTO delivery_methods (code, label, mode, status) VALUES ('company', 'Livraison en entreprise', 'company', 'inactive')");
  run("INSERT INTO delivery_methods (code, label, mode, status) VALUES ('relay', 'Point relais', 'relay', 'inactive')");
  const abidjan = idOf("SELECT id FROM delivery_zones WHERE city = 'Abidjan'");
  run("INSERT INTO delivery_rate_rules (zone_id, method_id, fee_xof, free_over_xof, min_order_xof) VALUES (?, ?, 1500, 30000, 0)", abidjan, idOf("SELECT id FROM delivery_methods WHERE code = 'home'"));
  run("INSERT INTO delivery_rate_rules (zone_id, method_id, fee_xof, free_over_xof, min_order_xof) VALUES (?, ?, 0, NULL, 0)", abidjan, idOf("SELECT id FROM delivery_methods WHERE code = 'pickup'"));

  // Moyens de paiement : seuls le paiement à la livraison et le sandbox sont opérationnels.
  // Les autres restent désactivés tant que le contrat et l'API du prestataire ne sont pas en place.
  const methods: [string, string, string, number, number][] = [
    ["cash_on_delivery", "Paiement à la livraison", "cash", 1, 1],
    ["sandbox_mobile_money", "Mobile money (simulation sandbox)", "sandbox", 1, 2],
    ["orange_money", "Orange Money (contrat requis)", "orange", 0, 3],
    ["mtn_momo", "MTN Mobile Money (contrat requis)", "mtn", 0, 4],
    ["moov_money", "Moov Money (contrat requis)", "moov", 0, 5],
    ["wave", "Wave (contrat requis)", "wave", 0, 6],
    ["card", "Visa / Mastercard (contrat requis)", "card", 0, 7],
    ["bank_transfer", "Virement bancaire (contrat requis)", "bank", 0, 8],
  ];
  for (const [code, label, provider, enabled, order] of methods) {
    run(
      "INSERT INTO payment_methods (code, label, provider, country_code, currency_code, enabled, requires_provider_webhook, sort_order) VALUES (?, ?, ?, 'CI', 'XOF', ?, ?, ?)",
      code, label, provider, enabled, provider === "sandbox" ? 1 : 0, order,
    );
  }

  run("INSERT INTO coupons (code, label, discount_type, discount_value, min_subtotal, status) VALUES ('BIENVENUE10', '-10 % dès 10 000 FCFA', 'percent', 10, 10000, 'active')");
  run("INSERT INTO coupons (code, label, discount_type, discount_value, min_subtotal, status) VALUES ('FAMILLE1500', '-1 500 FCFA dès 20 000 FCFA', 'fixed', 1500, 20000, 'active')");

  setSetting(system, "site", DEFAULT_SITE);
  setSetting(system, "main_menu", DEFAULT_MENU);
  saveAssistantSettings(system, {
    name: "Aya",
    enabled: true,
    instructions: "Aide le client à naviguer et acheter. Utilise uniquement les données du catalogue. N'invente ni prix, ni stock, ni délai.",
    retentionDays: 30,
  });
  for (const [term, expansions] of SYNONYMS) saveSynonym(system, term, expansions);

  for (const p of CMS_PAGES) {
    const pageId = createPage(system, { title: p.title, slug: p.slug });
    const draftId = saveDraft(system, pageId, { title: p.title, blocks: parseEditorText(p.text), note: "Contenu initial" });
    publishVersion(system, pageId, draftId);
  }
  report.pagesCms = CMS_PAGES.length;

  saveBanner(system, {
    title: "Produits frais du terroir ivoirien",
    subtitle: "Riz, attiéké, bissap, huiles : commandez et faites-vous livrer.",
    imageUrl: "/images/hero-rizieres.jpg",
    targetUrl: "/catalogue?origin=local",
    status: "published",
    sortOrder: 1,
  });

  if (opts.demoCatalog) {
    const warehouse = idOf("SELECT id FROM warehouses WHERE code = 'ABJ-01'");
    for (const p of DEMO_PRODUCTS) {
      const productId = createProduct(system, {
        name: p.name,
        description: p.description,
        aliases: p.aliases,
        categorySlug: slugify(p.category),
        productType: p.type,
        status: "draft",
      });
      for (const v of p.variants) {
        const variantId = addVariant(system, productId, {
          sku: v.sku, label: v.label, netValue: v.net, netUnit: v.unit, packageType: v.pkg, priceXof: v.price, salePriceXof: v.sale ?? null,
        });
        if (v.stock > 0) {
          receiveStock(system, { variantId, warehouseId: warehouse, quantity: v.stock, lotCode: `LOT-${v.sku}`, expiryDate: v.expiry ?? null, reason: "Stock initial de démonstration" });
        }
      }
      setProductStatus(system, productId, p.status);
    }
    report.produitsDemo = DEMO_PRODUCTS.length;
  }
  report.statut = "initialisée";
  return report;
}
