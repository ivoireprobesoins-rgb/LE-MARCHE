"use server";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/server/session";
import type { Permission } from "@/lib/rules/rbac";
import { createCategory, createProduct, addVariant, setProductStatus, type ProductStatus } from "@/lib/data/catalog";
import { receiveStock, adjustStock } from "@/lib/data/inventory";
import { transitionOrder } from "@/lib/data/orders";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/rules/orders";
import { createPage, saveDraft, publishVersion, restoreVersion, unpublishPage } from "@/lib/data/cms";
import { parseEditorText } from "@/lib/rules/cms";
import { setZoneStatus, setMethodStatus } from "@/lib/data/delivery";
import { setPaymentMethodEnabled } from "@/lib/data/settings";
import { setUserRoles } from "@/lib/data/users";
import { completeRefund } from "@/lib/data/orders";
import { commitImportJob } from "@/lib/data/imports";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => Number(String(f.get(k) ?? "").replace(/\s/g, ""));

/** Exécute une action métier : succès ou message d'erreur affiché à l'utilisateur, jamais de détail technique. */
async function run(back: string, permission: Permission, fn: () => void | Promise<void>, okMsg: string) {
  await requireStaff(permission);
  let flash = `ok=${encodeURIComponent(okMsg)}`;
  try {
    await fn();
  } catch (e) {
    const msg = e instanceof Error && e.message && !/SQLITE|constraint|undefined|null/i.test(e.message) ? e.message : "L'opération n'a pas pu être effectuée.";
    flash = `err=${encodeURIComponent(msg)}`;
  }
  redirect(`${back}${back.includes("?") ? "&" : "?"}${flash}`);
}

export async function createCategoryAction(f: FormData) {
  const user = await requireStaff("catalog.manage");
  return run("/admin/catalogue", "catalog.manage", () => { createCategory(user.id, { name: str(f, "name"), parentSlug: str(f, "parentSlug") || undefined, description: str(f, "description") || undefined }); }, "Catégorie créée.");
}

export async function createProductAction(f: FormData) {
  const user = await requireStaff("catalog.manage");
  return run("/admin/catalogue", "catalog.manage", () => {
    const id = createProduct(user.id, {
      name: str(f, "name"),
      categorySlug: str(f, "categorySlug"),
      brandName: str(f, "brandName") || undefined,
      productType: str(f, "productType") === "imported" ? "imported" : "local",
      originCountry: str(f, "originCountry") || undefined,
      description: str(f, "description") || undefined,
      status: (str(f, "status") || "draft") as ProductStatus,
    });
    const sku = str(f, "sku");
    if (sku) {
      addVariant(user.id, id, {
        sku, label: str(f, "label") || undefined, netValue: num(f, "netValue"), netUnit: str(f, "netUnit"),
        priceXof: num(f, "priceXof"), barcode: str(f, "barcode") || undefined,
      });
    }
  }, "Produit créé. Un produit en brouillon ou en attente de validation n'est pas vendable.");
}

export async function setProductStatusAction(f: FormData) {
  const user = await requireStaff("catalog.manage");
  return run("/admin/catalogue", "catalog.manage", () => setProductStatus(user.id, num(f, "productId"), str(f, "status") as ProductStatus), "Statut du produit mis à jour.");
}

export async function importCommitAction(f: FormData) {
  const user = await requireStaff("import.manage");
  return run("/admin/import", "import.manage", () => { commitImportJob(user.id, num(f, "jobId"), { publishValid: str(f, "publishValid") === "1" }); }, "Import enregistré.");
}

export async function receiveStockAction(f: FormData) {
  const user = await requireStaff("stock.manage");
  return run("/admin/stock", "stock.manage", () => receiveStock(user.id, {
    variantId: num(f, "variantId"), warehouseId: num(f, "warehouseId"), quantity: num(f, "quantity"),
    lotCode: str(f, "lotCode"), expiryDate: str(f, "expiryDate") || null, reason: str(f, "reason") || undefined,
  }), "Réception enregistrée.");
}

export async function adjustStockAction(f: FormData) {
  const user = await requireStaff("stock.manage");
  return run("/admin/stock", "stock.manage", () => adjustStock(user.id, {
    variantId: num(f, "variantId"), warehouseId: num(f, "warehouseId"), delta: num(f, "delta"), reason: str(f, "reason"),
  }), "Ajustement journalisé.");
}

export async function orderStatusAction(f: FormData) {
  const user = await requireStaff("orders.manage");
  const to = str(f, "status") as OrderStatus;
  return run("/admin/commandes", "orders.manage", () => {
    if (!ORDER_STATUSES.includes(to)) throw new Error("Statut inconnu.");
    transitionOrder(user.id, num(f, "orderId"), to, str(f, "note") || undefined);
  }, "Statut de la commande mis à jour.");
}

export async function cmsCreateAction(f: FormData) {
  const user = await requireStaff("cms.edit");
  return run("/admin/cms", "cms.edit", () => { createPage(user.id, { title: str(f, "title"), slug: str(f, "slug") || undefined }); }, "Page créée en brouillon.");
}

export async function cmsSaveAction(f: FormData) {
  const user = await requireStaff("cms.edit");
  const pageId = num(f, "pageId");
  return run(`/admin/cms?page=${pageId}`, "cms.edit", () => {
    const blocks = parseEditorText(str(f, "content"));
    saveDraft(user.id, pageId, { title: str(f, "title"), blocks, note: str(f, "note") || undefined });
  }, "Brouillon enregistré. Prévisualisez-le avant publication.");
}

export async function cmsPublishAction(f: FormData) {
  const user = await requireStaff("cms.publish");
  const pageId = num(f, "pageId");
  return run(`/admin/cms?page=${pageId}`, "cms.publish", () => publishVersion(user.id, pageId), "Page publiée.");
}

export async function cmsUnpublishAction(f: FormData) {
  const user = await requireStaff("cms.publish");
  const pageId = num(f, "pageId");
  return run(`/admin/cms?page=${pageId}`, "cms.publish", () => unpublishPage(user.id, pageId), "Page dépubliée.");
}

export async function cmsRestoreAction(f: FormData) {
  const user = await requireStaff("cms.publish");
  const pageId = num(f, "pageId");
  return run(`/admin/cms?page=${pageId}`, "cms.publish", () => { restoreVersion(user.id, pageId, num(f, "versionId")); }, "Version restaurée en brouillon.");
}

export async function zoneStatusAction(f: FormData) {
  const user = await requireStaff("delivery.manage");
  return run("/admin/livraison", "delivery.manage", () => setZoneStatus(user.id, num(f, "zoneId"), str(f, "status") === "active" ? "active" : "inactive"), "Zone mise à jour.");
}

export async function methodStatusAction(f: FormData) {
  const user = await requireStaff("delivery.manage");
  return run("/admin/livraison", "delivery.manage", () => setMethodStatus(user.id, num(f, "methodId"), str(f, "status") === "active" ? "active" : "inactive"), "Méthode mise à jour.");
}

export async function paymentToggleAction(f: FormData) {
  const user = await requireStaff("settings.manage");
  return run("/admin/livraison", "settings.manage", () => setPaymentMethodEnabled(user.id, str(f, "code"), str(f, "enabled") === "1"), "Moyen de paiement mis à jour.");
}

export async function refundCompleteAction(f: FormData) {
  const user = await requireStaff("refunds.manage");
  return run("/admin/commandes", "refunds.manage", () => completeRefund(user.id, num(f, "refundId")), "Remboursement confirmé et journalisé.");
}

export async function userRolesAction(f: FormData) {
  const user = await requireStaff("users.manage");
  return run("/admin/utilisateurs", "users.manage", () => setUserRoles(user.id, num(f, "userId"), f.getAll("roles").map(String)), "Rôles mis à jour.");
}

export async function importUploadAction(f: FormData) {
  const user = await requireStaff("import.manage");
  const file = f.get("file");
  let target = "/admin/import";
  try {
    if (!(file instanceof File) || file.size === 0) throw new Error("Choisissez un fichier CSV ou Excel.");
    const { validateImportFile } = await import("@/lib/data/imports");
    const res = validateImportFile(user.id, file.name, Buffer.from(await file.arrayBuffer()));
    target = `/admin/import?job=${res.jobId}&ok=${encodeURIComponent("Fichier analysé. Vérifiez le rapport avant de confirmer.")}`;
  } catch (e) {
    target = `/admin/import?err=${encodeURIComponent(e instanceof Error ? e.message : "Fichier non lisible.")}`;
  }
  redirect(target);
}
