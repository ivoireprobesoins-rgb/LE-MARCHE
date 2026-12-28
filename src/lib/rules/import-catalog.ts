import { normalizeText, slugify } from "./text";
import { parseUnitCode, toBaseAmount, type UnitCode, type UnitType } from "./units";

/**
 * Import catalogue : analyse CSV (séparateur , ; ou tabulation) et validation ligne par ligne.
 * Une ligne = une variante vendable. Les lignes d'un même product_slug forment une fiche produit.
 * La validation ne touche pas à la base : elle reçoit les références existantes en paramètre.
 */

export const REQUIRED_COLUMNS = [
  "product_slug",
  "product_name",
  "category_slug",
  "variant_sku",
  "unit_type",
  "net_value",
  "net_unit",
  "price_xof",
] as const;

export const OPTIONAL_COLUMNS = [
  "brand",
  "origin_country",
  "product_type",
  "description",
  "aliases",
  "barcode",
  "variant_label",
  "package_type",
  "sale_price_xof",
  "stock_quantity",
  "needs_validation",
] as const;

export const ALL_COLUMNS = [...REQUIRED_COLUMNS, ...OPTIONAL_COLUMNS];

export type RawRecord = Record<string, string>;
export type RowIssue = { line: number; column?: string; message: string };

export type NormalizedRow = {
  line: number;
  productSlug: string;
  productName: string;
  categorySlug: string;
  brandName: string | null;
  originCountry: string;
  productType: "local" | "imported";
  description: string | null;
  aliases: string;
  sku: string;
  barcode: string | null;
  variantLabel: string;
  unitType: UnitType;
  netValue: number;
  netUnit: UnitCode;
  baseAmount: number;
  packageType: string | null;
  priceXof: number;
  salePriceXof: number | null;
  stockQuantity: number;
  needsValidation: boolean;
  action: "create" | "update";
};

export type ImportReport = {
  totalRows: number;
  acceptedRows: number;
  rejectedRows: number;
  rejected: { line: number; errors: RowIssue[] }[];
  warnings: RowIssue[];
  createCount: number;
  updateCount: number;
};

export interface ImportContext {
  existingSkus: Map<string, { productSlug: string }>;
  existingBarcodes: Map<string, string>; // barcode -> sku
  categorySlugs: Set<string>;
}

/** Parseur CSV avec guillemets, retours à la ligne dans les champs et BOM UTF-8. */
export function parseDelimited(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, "");
  const firstLine = src.split(/\r?\n/, 1)[0] ?? "";
  const counts: Record<string, number> = { ";": 0, ",": 0, "\t": 0 };
  let inQuotes = false;
  for (const ch of firstLine) {
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes && ch in counts) counts[ch]++;
  }
  const delimiter = Object.keys(counts).reduce((best, k) => (counts[k] > counts[best] ? k : best), ",");

  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
      } else {
        field += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === delimiter) {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += c;
    }
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

/** Transforme une matrice (première ligne = en-têtes) en enregistrements. Vérifie les colonnes obligatoires. */
export function tableToRecords(table: string[][]): { records: { line: number; data: RawRecord }[]; errors: RowIssue[] } {
  if (table.length === 0) return { records: [], errors: [{ line: 0, message: "fichier vide" }] };
  const headers = table[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  const errors: RowIssue[] = [];
  for (const col of REQUIRED_COLUMNS) {
    if (!headers.includes(col)) errors.push({ line: 1, column: col, message: `colonne obligatoire absente : ${col}` });
  }
  for (const h of headers) {
    if (h && !(ALL_COLUMNS as readonly string[]).includes(h)) {
      errors.push({ line: 1, column: h, message: `colonne inconnue ignorée : ${h}` });
    }
  }
  const records = table.slice(1).map((cells, idx) => {
    const data: RawRecord = {};
    headers.forEach((h, i) => {
      if (h) data[h] = (cells[i] ?? "").trim();
    });
    return { line: idx + 2, data };
  });
  return { records, errors };
}

const toNumber = (raw: string): number => Number(raw.replace(/\s/g, "").replace(",", "."));
const isIntegerString = (raw: string) => /^\d+$/.test(raw);

/** Valide et normalise les lignes. Les avertissements n'empêchent pas l'import. */
export function validateRecords(
  records: { line: number; data: RawRecord }[],
  ctx: ImportContext,
): { rows: NormalizedRow[]; report: ImportReport } {
  const rows: NormalizedRow[] = [];
  const rejected: { line: number; errors: RowIssue[] }[] = [];
  const warnings: RowIssue[] = [];
  const seenSkus = new Set<string>();
  const seenBarcodes = new Map<string, string>();
  const productMeta = new Map<string, { name: string; category: string }>();

  for (const { line, data } of records) {
    const errors: RowIssue[] = [];
    const err = (column: string | undefined, message: string) => errors.push({ line, column, message });
    const req = (col: (typeof REQUIRED_COLUMNS)[number]) => {
      if (!data[col]) err(col, `valeur obligatoire manquante : ${col}`);
      return data[col] ?? "";
    };

    const productSlug = slugify(req("product_slug"));
    const productName = req("product_name");
    const categorySlug = req("category_slug").toLowerCase();
    const sku = req("variant_sku").toUpperCase();
    const unitTypeRaw = req("unit_type").toLowerCase();
    const netValueRaw = req("net_value");
    const netUnitRaw = req("net_unit");
    const priceRaw = req("price_xof");

    if (categorySlug && !ctx.categorySlugs.has(categorySlug)) {
      err("category_slug", `catégorie inconnue : ${categorySlug}`);
    }
    const unitType = (["mass", "volume", "piece"] as const).find((t) => t === unitTypeRaw);
    if (unitTypeRaw && !unitType) err("unit_type", "type d'unité attendu : mass, volume ou piece");

    const netUnit = netUnitRaw ? parseUnitCode(netUnitRaw) : null;
    if (netUnitRaw && !netUnit) err("net_unit", `unité inconnue : ${netUnitRaw}`);

    const netValue = netValueRaw ? toNumber(netValueRaw) : NaN;
    if (netValueRaw && (!Number.isFinite(netValue) || netValue <= 0)) err("net_value", "quantité nette invalide (nombre > 0)");

    let baseAmount = 0;
    if (unitType && netUnit && Number.isFinite(netValue) && netValue > 0) {
      try {
        const res = toBaseAmount(netValue, netUnit, unitType);
        baseAmount = res.base;
      } catch (e) {
        err("net_unit", e instanceof Error ? e.message : "unité incohérente avec le type");
      }
    }

    const price = priceRaw ? (isIntegerString(priceRaw) ? Number(priceRaw) : NaN) : NaN;
    if (priceRaw && !Number.isSafeInteger(price)) err("price_xof", "prix invalide : entier XOF attendu (sans décimales)");

    let salePrice: number | null = null;
    if (data.sale_price_xof) {
      const s = isIntegerString(data.sale_price_xof) ? Number(data.sale_price_xof) : NaN;
      if (!Number.isSafeInteger(s)) err("sale_price_xof", "prix promotionnel invalide");
      else if (Number.isSafeInteger(price) && s > price) err("sale_price_xof", "le prix promotionnel dépasse le prix normal");
      else salePrice = s;
    }

    let stockQuantity = 0;
    if (data.stock_quantity) {
      if (!isIntegerString(data.stock_quantity)) err("stock_quantity", "quantité en stock : entier positif attendu");
      else stockQuantity = Number(data.stock_quantity);
    }

    const barcode = data.barcode ? data.barcode.replace(/\s/g, "") : null;
    if (barcode !== null) {
      if (!/^\d{8}$|^\d{12,14}$/.test(barcode)) err("barcode", "code-barres invalide (EAN-8, UPC-12 ou EAN-13/14 attendu)");
      else {
        const owner = seenBarcodes.get(barcode) ?? ctx.existingBarcodes.get(barcode);
        if (owner && owner !== sku) err("barcode", `code-barres déjà utilisé par le SKU ${owner}`);
      }
    }

    if (sku) {
      if (seenSkus.has(sku)) err("variant_sku", `SKU en double dans le fichier : ${sku}`);
    }

    const productType = (data.product_type || "local").toLowerCase();
    if (productType !== "local" && productType !== "imported") err("product_type", "local ou imported attendu");

    const meta = productMeta.get(productSlug);
    if (meta && productSlug && (meta.name !== productName || meta.category !== categorySlug)) {
      err("product_slug", "les lignes d'un même produit doivent avoir le même nom et la même catégorie");
    }

    const existingSku = sku ? ctx.existingSkus.get(sku) : undefined;
    if (existingSku && existingSku.productSlug !== productSlug) {
      err("variant_sku", `le SKU ${sku} appartient déjà au produit ${existingSku.productSlug}`);
    }

    const needsValidation = /^(1|oui|yes|true|vrai)$/i.test(data.needs_validation ?? "");
    if (!errors.length) {
      if (!meta) productMeta.set(productSlug, { name: productName, category: categorySlug });
      seenSkus.add(sku);
      if (barcode) seenBarcodes.set(barcode, sku);
      if (!data.variant_label && netValue) warnings.push({ line, column: "variant_label", message: "libellé de variante généré automatiquement" });
      rows.push({
        line,
        productSlug,
        productName,
        categorySlug,
        brandName: data.brand || null,
        originCountry: (data.origin_country || "CI").toUpperCase().slice(0, 2),
        productType: productType as "local" | "imported",
        description: data.description || null,
        aliases: data.aliases ?? "",
        sku,
        barcode,
        variantLabel: data.variant_label || `${netValue} ${netUnit}`.replace(".", ","),
        unitType: unitType!,
        netValue,
        netUnit: netUnit!,
        baseAmount,
        packageType: data.package_type || null,
        priceXof: price,
        salePriceXof: salePrice,
        stockQuantity,
        needsValidation,
        action: existingSku ? "update" : "create",
      });
    } else {
      rejected.push({ line, errors });
    }
  }

  const accepted = rows.length;
  return {
    rows,
    report: {
      totalRows: records.length,
      acceptedRows: accepted,
      rejectedRows: rejected.length,
      rejected,
      warnings,
      createCount: rows.filter((r) => r.action === "create").length,
      updateCount: rows.filter((r) => r.action === "update").length,
    },
  };
}

/** Modèle de fichier téléchargeable (une ligne d'exemple, données fictives à remplacer). */
export function importTemplateCsv(): string {
  const example: Record<string, string> = {
    product_slug: "riz-parfume-local",
    product_name: "Riz parfumé local",
    category_slug: "riz-et-farines",
    brand: "",
    origin_country: "CI",
    product_type: "local",
    description: "Riz parfumé de producteurs locaux",
    aliases: "riz parfume",
    barcode: "",
    variant_sku: "RIZ-PARF-5KG",
    variant_label: "5 kg",
    unit_type: "mass",
    net_value: "5",
    net_unit: "kg",
    package_type: "sac",
    price_xof: "5500",
    sale_price_xof: "",
    stock_quantity: "40",
    needs_validation: "non",
  };
  const header = ALL_COLUMNS.join(";");
  const line = ALL_COLUMNS.map((c) => example[c] ?? "").join(";");
  return `${header}\n${line}\n`;
}

export function normalizeForSearch(...parts: (string | null | undefined)[]): string {
  return normalizeText(parts.filter(Boolean).join(" "));
}
