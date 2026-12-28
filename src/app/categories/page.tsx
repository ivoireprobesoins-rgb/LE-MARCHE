import Link from "next/link";
import type { Metadata } from "next";
import { listCategories } from "@/lib/data/catalog";
import { PageTitle } from "@/components/site";
export const metadata: Metadata = { title: "Catégories" };

export default function Categories() {
  const cats = listCategories();
  return (
    <div>
      <PageTitle title="Toutes les familles de produits" intro={`${cats.length} familles pour trouver rapidement ce dont vous avez besoin.`} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cats.map((c) => (
          <Link key={c.slug} href={`/catalogue?category=${c.slug}`} className="flex items-center justify-between rounded-2xl border border-cream-300 bg-white p-4 hover:border-brand-400">
            <span className="font-semibold">{c.name}</span>
            <span className="text-sm text-ink-500">{c.productCount} produit(s)</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
