import { normalizeText } from "./text";

/**
 * Assistant « Aya » : compréhension de l'intention côté règles (déterministe, sans invention).
 * Les réponses sont ensuite construites à partir des outils métier (données réelles).
 */

export type Intent =
  | "greeting"
  | "search_products"
  | "build_budget_cart"
  | "compare_products"
  | "get_order_status"
  | "explain_delivery"
  | "explain_payment"
  | "request_add_to_cart"
  | "complaint_handoff"
  | "help";

export type ParsedMessage = {
  intent: Intent;
  query: string;
  budgetXof: number | null;
  orderNumber: string | null;
};

const STOP_WORDS = new Set([
  "je", "veux", "voudrais", "cherche", "chercher", "trouve", "trouver", "un", "une", "des", "le", "la", "les", "du", "de",
  "d", "l", "pour", "avec", "sans", "et", "ou", "au", "aux", "a", "est", "il", "y", "en", "sur", "mon", "ma", "mes",
  "svp", "stp", "bonjour", "salut", "bonsoir", "merci", "moi", "vous", "tu", "peux", "pouvez", "me", "montre", "moins",
  "plus", "cher", "fcfa", "francs", "franc", "xof",
  "budget", "courses", "liste", "panier", "mois", "semaine", "famille", "personnes", "personne", "dois", "faire", "mettre",
]);

export function extractBudget(text: string): number | null {
  const m = /(\d[\d\s.,]*)\s*(f\b|fcfa|xof|francs?)/i.exec(normalizeText(text).replace(/\u202f|\u00a0/g, " "));
  if (!m) return null;
  const digits = m[1].replace(/[\s.,]/g, "");
  const value = Number(digits);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

export function extractOrderNumber(text: string): string | null {
  const m = /\bLMC-\d{8}-[A-Za-z0-9]{5}\b/i.exec(text);
  return m ? m[0].toUpperCase() : null;
}

/** Mots-clés significatifs pour la recherche (sans mots vides, sans montants). */
export function extractSearchQuery(text: string): string {
  const cleaned = normalizeText(text).replace(/\d+/g, " ");
  return cleaned
    .split(" ")
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))
    .join(" ")
    .trim();
}

export function parseMessage(raw: string): ParsedMessage {
  const text = normalizeText(raw);
  const orderNumber = extractOrderNumber(raw);
  const budgetXof = extractBudget(raw);
  const query = extractSearchQuery(raw);
  const has = (re: RegExp) => re.test(text);

  let intent: Intent;
  if (has(/\b(reclamation|plainte|probleme|conseiller|agent humain|parler a une personne|service client)\b/)) {
    intent = "complaint_handoff";
  } else if (orderNumber || has(/\b(statut|suivi|ou en est|où en est|ma commande|mes commandes)\b/)) {
    intent = "get_order_status";
  } else if (has(/\b(ajoute|ajouter|mets? dans le panier|met dans le panier)\b/)) {
    intent = "request_add_to_cart";
  } else if (budgetXof !== null && has(/\b(budget|panier|liste|courses|pour)\b/)) {
    intent = "build_budget_cart";
  } else if (has(/\b(livraison|livrer|retrait|créneau|creneau|zone|delai|délai|frais de livraison)\b/)) {
    intent = "explain_delivery";
  } else if (has(/\b(paiement|payer|wave|orange|mtn|moov|mobile money|carte|virement)\b/)) {
    intent = "explain_payment";
  } else if (has(/\b(compar|moins cher|meilleur prix|prix au kilo|prix au kg|prix au litre)\b/)) {
    intent = "compare_products";
  } else if (has(/\b(aide|comment ca marche|comment ça marche|que peux|que pouvez)\b/)) {
    intent = "help";
  } else if (query.length === 0) {
    intent = has(/\b(bonjour|salut|bonsoir|hello|coucou)\b/) ? "greeting" : "help";
  } else {
    intent = "search_products";
  }
  return { intent, query, budgetXof, orderNumber };
}

/** Sélection budgétaire : glouton par prix au kilo/litre croissant, sans dépasser le budget. */
export function buildBudgetSelection<T extends { id: number; unitPriceXof: number; referenceCost: number }>(
  candidates: T[],
  budget: number,
  maxLines = 8,
): { picked: (T & { quantity: number })[]; total: number } {
  const sorted = [...candidates].sort((a, b) => a.referenceCost - b.referenceCost || a.unitPriceXof - b.unitPriceXof);
  const picked: (T & { quantity: number })[] = [];
  let total = 0;
  for (const c of sorted) {
    if (picked.length >= maxLines) break;
    if (c.unitPriceXof <= 0 || total + c.unitPriceXof > budget) continue;
    picked.push({ ...c, quantity: 1 });
    total += c.unitPriceXof;
  }
  return { picked, total };
}

export const ASSISTANT_DISCLAIMER =
  "Je m'appuie uniquement sur le catalogue et les informations validées. Je n'ajoute rien au panier sans votre accord.";
