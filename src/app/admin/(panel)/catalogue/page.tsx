import { requireStaff } from "@/lib/server/session";
import { listCategories, listAdminProducts, type ProductStatus } from "@/lib/data/catalog";
import { Card, Flash, Section, DataTable, input, label, btn, Badge } from "@/components/ui";
import { createCategoryAction, createProductAction, setProductStatusAction } from "../actions";
const UNIT_CODES = ["kg", "g", "L", "cl", "ml", "piece"] as const;
export const dynamic = "force-dynamic";

const STATUSES: ProductStatus[] = ["draft", "pending_validation", "published", "hidden", "archived"];
const STATUS_LABEL: Record<ProductStatus, string> = { draft: "Brouillon", pending_validation: "À valider", published: "Publié", hidden: "Masqué", archived: "Archivé" };

export default async function AdminCatalogue({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string; q?: string; status?: string }> }) {
  const sp = await searchParams;
  await requireStaff("catalog.manage");
  const cats = listCategories({ includeHidden: true });
  const products = listAdminProducts({ q: sp.q, status: STATUSES.includes(sp.status as ProductStatus) ? (sp.status as ProductStatus) : undefined });
  return (
    <div className="space-y-10">
      <Flash ok={sp.ok} err={sp.err} />
      <Section title="Catégories" subtitle="Les 48 familles sont préchargées. Création sans code : nom, parent et description suffisent.">
        <Card>
          <form action={createCategoryAction} className="grid gap-3 md:grid-cols-4">
            <div><label className={label} htmlFor="c-name">Nom</label><input id="c-name" name="name" required className={input} /></div>
            <div><label className={label} htmlFor="c-parent">Rayon parent (facultatif)</label>
              <select id="c-parent" name="parentSlug" className={input}><option value="">— aucun —</option>{cats.filter((c) => !c.parent_id).map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></div>
            <div className="md:col-span-2"><label className={label} htmlFor="c-desc">Description</label><input id="c-desc" name="description" className={input} /></div>
            <div><button className={btn.primary}>Créer la catégorie</button></div>
          </form>
        </Card>
        <p className="text-sm text-ink-600">{cats.length} catégories ({cats.filter((c) => c.status === "hidden").length} masquée(s)).</p>
      </Section>

      <Section title="Nouveau produit" subtitle="Un produit reste invisible tant qu'il n'est pas publié. Un produit importé exige un pays d'origine.">
        <Card>
          <form action={createProductAction} className="grid gap-3 md:grid-cols-3">
            <div><label className={label} htmlFor="p-name">Nom *</label><input id="p-name" name="name" required className={input} /></div>
            <div><label className={label} htmlFor="p-cat">Catégorie *</label>
              <select id="p-cat" name="categorySlug" required className={input}>{cats.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></div>
            <div><label className={label} htmlFor="p-brand">Marque</label><input id="p-brand" name="brandName" className={input} /></div>
            <div><label className={label} htmlFor="p-type">Type</label>
              <select id="p-type" name="productType" className={input}><option value="local">Local</option><option value="imported">Importé</option></select></div>
            <div><label className={label} htmlFor="p-origin">Pays d'origine (si importé)</label><input id="p-origin" name="originCountry" maxLength={2} placeholder="FR" className={input} /></div>
            <div><label className={label} htmlFor="p-status">Statut initial</label>
              <select id="p-status" name="status" className={input}><option value="draft">Brouillon</option><option value="pending_validation">À valider</option><option value="published">Publié</option></select></div>
            <div className="md:col-span-3"><label className={label} htmlFor="p-desc">Description</label><textarea id="p-desc" name="description" rows={2} className={input} /></div>
            <fieldset className="md:col-span-3 grid gap-3 rounded-xl border border-dashed p-3 md:grid-cols-6">
              <legend className="px-1 text-sm font-semibold">Premier format (facultatif)</legend>
              <div><label className={label} htmlFor="v-sku">SKU</label><input id="v-sku" name="sku" className={input} /></div>
              <div><label className={label} htmlFor="v-barcode">Code-barres</label><input id="v-barcode" name="barcode" className={input} /></div>
              <div><label className={label} htmlFor="v-label">Libellé</label><input id="v-label" name="label" placeholder="1 kg" className={input} /></div>
              <div><label className={label} htmlFor="v-val">Contenance</label><input id="v-val" name="netValue" type="number" step="any" className={input} /></div>
              <div><label className={label} htmlFor="v-unit">Unité</label><select id="v-unit" name="netUnit" className={input}>{UNIT_CODES.map((u) => <option key={u} value={u}>{u}</option>)}</select></div>
              <div><label className={label} htmlFor="v-price">Prix (FCFA)</label><input id="v-price" name="priceXof" type="number" min={0} step={1} className={input} /></div>
            </fieldset>
            <div><button className={btn.primary}>Créer le produit</button></div>
          </form>
        </Card>
      </Section>

      <Section title="Produits" action={<form className="flex gap-2"><input name="q" defaultValue={sp.q ?? ""} placeholder="Rechercher" className={input} /><select name="status" defaultValue={sp.status ?? ""} className={input}><option value="">Tous</option>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select><button className={btn.smallGhost}>Filtrer</button></form>}>
        <DataTable head={["Produit", "Catégorie", "Statut", "Action"]}>
          {products.items.map((p) => (
            <tr key={p.id}>
              <td className="px-4 py-3 font-medium">{p.name}<div className="text-xs text-ink-500">{p.productType === "local" ? "Local" : `Importé · ${p.originCountry}`}</div></td>
              <td className="px-4 py-3">{p.categoryName}</td>
              <td className="px-4 py-3"><Badge tone={p.sellable > 0 ? "green" : "gold"}>{STATUS_LABEL[p.status as ProductStatus] ?? p.status}</Badge></td>
              <td className="px-4 py-3">
                <form action={setProductStatusAction} className="flex gap-2">
                  <input type="hidden" name="productId" value={p.id} />
                  <select name="status" defaultValue={p.status} aria-label={`Statut de ${p.name}`} className="rounded-lg border px-2 py-1 text-xs">{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select>
                  <button className={btn.smallGhost}>OK</button>
                </form>
              </td>
            </tr>
          ))}
        </DataTable>
        <p className="text-sm text-ink-500">{products.total} produit(s).</p>
      </Section>
    </div>
  );
}
