import type { Metadata } from "next";
import { listCategories, listProducts, type ProductQuery } from "@/lib/data/catalog";
import { PageTitle, ProductGrid, Pagination } from "@/components/site";
import { SearchBox } from "@/components/SearchBox";
export const metadata: Metadata = { title: "Catalogue" };

type SP = Record<string, string | undefined>;
export default async function Catalogue({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const sort = (["prix_asc", "prix_desc", "nouveautes", "pertinence"].includes(sp.sort ?? "") ? sp.sort : "pertinence") as ProductQuery["sort"];
  const q: ProductQuery = {
    q: sp.q?.slice(0, 120),
    categorySlug: sp.category,
    origin: sp.origin === "local" || sp.origin === "imported" ? sp.origin : undefined,
    promo: sp.promo === "1",
    inStock: sp.inStock === "1",
    sort,
    page,
    pageSize: 24,
  };
  const res = listProducts(q);
  const cats = listCategories();
  const current = cats.find((c) => c.slug === sp.category);
  const title = sp.promo === "1" ? "Promotions" : current ? current.name : sp.origin === "local" ? "Produits locaux" : sp.origin === "imported" ? "Produits importés" : "Catalogue";
  const params = Object.fromEntries(Object.entries(sp).filter(([k, v]) => k !== "page" && v) as [string, string][]);
  return (
    <div>
      <PageTitle title={title} intro={`${res.total} produit(s). Les prix au kilo ou au litre sont indiqués sur chaque fiche.`} />
      <div className="mb-6 md:hidden"><SearchBox defaultValue={sp.q ?? ""} /></div>
      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside aria-label="Filtres" className="space-y-6 text-sm">
          <form action="/catalogue" method="get" className="space-y-4 rounded-2xl bg-white p-4 shadow-card">
            <input type="hidden" name="q" value={sp.q ?? ""} />
            <div>
              <label htmlFor="category" className="mb-1 block font-semibold">Rayon</label>
              <select id="category" name="category" defaultValue={sp.category ?? ""} className="w-full rounded-lg border border-cream-300 px-2 py-2">
                <option value="">Tous les rayons</option>
                {cats.filter((c) => c.productCount > 0).map((c) => <option key={c.slug} value={c.slug}>{c.name} ({c.productCount})</option>)}
              </select>
            </div>
            <fieldset>
              <legend className="mb-1 font-semibold">Origine</legend>
              {[["", "Toutes"], ["local", "Locaux"], ["imported", "Importés"]].map(([v, l]) => (
                <label key={v} className="mr-3 inline-flex items-center gap-1"><input type="radio" name="origin" value={v} defaultChecked={(sp.origin ?? "") === v} />{l}</label>
              ))}
            </fieldset>
            <label className="flex items-center gap-2"><input type="checkbox" name="promo" value="1" defaultChecked={sp.promo === "1"} />En promotion</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="inStock" value="1" defaultChecked={sp.inStock === "1"} />En stock uniquement</label>
            <div>
              <label htmlFor="sort" className="mb-1 block font-semibold">Trier par</label>
              <select id="sort" name="sort" defaultValue={sort} className="w-full rounded-lg border border-cream-300 px-2 py-2">
                <option value="pertinence">Pertinence</option>
                <option value="prix_asc">Prix croissant</option>
                <option value="prix_desc">Prix décroissant</option>
                <option value="nouveautes">Nouveautés</option>
              </select>
            </div>
            <button className="w-full rounded-xl bg-brand-500 px-3 py-2 font-semibold text-white hover:bg-brand-600">Appliquer</button>
            <a href="/catalogue" className="block text-center text-brand-700">Réinitialiser</a>
          </form>
        </aside>
        <div>
          <ProductGrid products={res.items} />
          <Pagination basePath="/catalogue" params={params} page={res.page} total={res.total} pageSize={res.pageSize} />
        </div>
      </div>
    </div>
  );
}
