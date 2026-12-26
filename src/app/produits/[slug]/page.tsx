import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProductBySlug, relatedProducts } from "@/lib/data/catalog";
import { Crumbs } from "@/components/ui";
import { ProductGrid } from "@/components/site";
import { AddToCart } from "@/components/AddToCart";
import { plain } from "@/lib/server/plain";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = getProductBySlug(slug);
  return { title: p?.name ?? "Produit" };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const p = getProductBySlug(slug);
  if (!p) notFound();
  const related = relatedProducts(p.categorySlug, p.slug);
  return (
    <div className="space-y-12">
      <Crumbs items={[{ label: "Accueil", href: "/" }, { label: p.categoryName, href: `/catalogue?category=${p.categorySlug}` }, { label: p.name }]} />
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="flex aspect-square items-center justify-center rounded-3xl bg-cream-200 text-7xl">
          {p.imageUrl ? <img src={p.imageUrl} alt={p.name} className="h-full w-full rounded-3xl object-cover" /> : <span aria-hidden>🧺</span>}
        </div>
        <div className="space-y-5">
          <p className="text-sm text-ink-500">{p.categoryName}{p.brandName ? ` · ${p.brandName}` : ""} · {p.productType === "local" ? "Produit local" : `Importé (${p.originCountry})`}</p>
          <h1 className="font-serif text-3xl font-semibold sm:text-4xl">{p.name}</h1>
          {p.description && <p className="text-ink-700">{p.description}</p>}
          <AddToCart variants={plain(p.variants.filter((v) => v.status === "active"))} />
          <p className="text-xs text-ink-500">Les prix sont exprimés en FCFA TTC. 1 L et 1 kg ne sont pas équivalents : comparez le prix de référence indiqué pour chaque format.</p>
          <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            {p.ingredients && <div><dt className="font-semibold">Composition</dt><dd className="text-ink-700">{p.ingredients}</dd></div>}
            {p.allergens && <div><dt className="font-semibold">Allergènes</dt><dd className="text-ink-700">{p.allergens}</dd></div>}
            {p.storageConditions && <div><dt className="font-semibold">Conservation</dt><dd className="text-ink-700">{p.storageConditions}</dd></div>}
          </dl>
        </div>
      </div>
      {related.length > 0 && (
        <section aria-labelledby="rel">
          <h2 id="rel" className="mb-4 font-serif text-2xl font-semibold">Dans le même rayon</h2>
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  );
}
