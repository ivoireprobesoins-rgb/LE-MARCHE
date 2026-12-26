import Link from "next/link";
import { formatXof } from "@/lib/rules/money";
import type { ProductCard as ProductCardT } from "@/lib/data/catalog";

export function ProductCard({ p }: { p: ProductCardT }) {
  const origin = p.productType === "local" ? "Local" : `Importé · ${p.originCountry}`;
  return (
    <Link href={`/produits/${p.slug}`} className="group flex flex-col overflow-hidden rounded-2xl border border-cream-300/70 bg-white shadow-card transition hover:-translate-y-0.5 hover:shadow-soft">
      <div className="flex aspect-square items-center justify-center bg-cream-200 text-4xl text-brand-300">
        {p.imageUrl ? <img src={p.imageUrl} alt="" className="h-full w-full object-cover" /> : <span aria-hidden>🧺</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <p className="text-xs text-ink-500">{p.categoryName} · {origin}</p>
        <h3 className="line-clamp-2 font-semibold text-ink-900 group-hover:text-brand-700">{p.name}</h3>
        {p.brandName && <p className="text-xs text-ink-500">{p.brandName}</p>}
        <div className="mt-auto flex items-baseline gap-2 pt-2">
          <span className="font-bold text-brand-700">{p.priceFrom ? `${formatXof(p.priceFrom)}` : "—"}</span>
          {p.onSale && <span className="rounded-full bg-gold-300 px-2 py-0.5 text-xs font-semibold text-ink-900">Promo</span>}
        </div>
        <p className={`text-xs ${p.sellable > 0 ? "text-brand-700" : "text-red-700"}`}>{p.sellable > 0 ? "Disponible" : "Rupture"}</p>
      </div>
    </Link>
  );
}
