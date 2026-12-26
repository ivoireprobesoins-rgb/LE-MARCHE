import Link from "next/link";
import { homepageSections, listCategories } from "@/lib/data/catalog";
import { listPublishedBanners, getPublishedPage } from "@/lib/data/cms";
import { ProductGrid } from "@/components/site";
import { SearchBox } from "@/components/SearchBox";
import { blocksToText } from "@/lib/server/blocks";

export default function Home() {
  const sections = homepageSections();
  const banners = listPublishedBanners();
  const cats = listCategories().slice(0, 12);
  const intro = getPublishedPage("accueil");
  return (
    <div className="space-y-14">
      <section className="overflow-hidden rounded-3xl bg-brand-500 px-6 py-12 text-white sm:px-12">
        <p className="text-sm font-semibold uppercase tracking-wider text-gold-300">Livraison à domicile en Côte d'Ivoire</p>
        <h1 className="mt-3 max-w-2xl font-serif text-4xl font-semibold leading-tight sm:text-5xl">Le marché de vos produits du quotidien, chez vous.</h1>
        <p className="mt-4 max-w-xl text-brand-100">{intro ? blocksToText(intro.blocks) : "Produits locaux et importés, prix clairs au kilo ou au litre, paiement à la livraison ou en ligne."}</p>
        <div className="mt-6 max-w-md md:hidden"><SearchBox /></div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/catalogue" className="rounded-xl bg-gold-400 px-5 py-3 font-semibold text-ink-900 hover:bg-gold-300">Voir le catalogue</Link>
          <Link href="/categories" className="rounded-xl border border-white/40 px-5 py-3 font-semibold hover:bg-white/10">Parcourir les rayons</Link>
        </div>
      </section>

      {banners.length > 0 && (
        <section className="grid gap-4 md:grid-cols-2">
          {banners.map((b) => (
            <Link key={b.id} href={b.target_url} className="rounded-2xl bg-gold-100 p-6 hover:bg-gold-300/60">
              <p className="font-serif text-xl font-semibold">{b.title}</p>
              {b.subtitle && <p className="mt-1 text-sm text-ink-700">{b.subtitle}</p>}
            </Link>
          ))}
        </section>
      )}

      <section aria-labelledby="rayons">
        <div className="mb-4 flex items-end justify-between"><h2 id="rayons" className="font-serif text-2xl font-semibold">Rayons</h2><Link href="/categories" className="text-sm font-semibold text-brand-700">Toutes les familles</Link></div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {cats.map((c) => (
            <Link key={c.slug} href={`/catalogue?category=${c.slug}`} className="rounded-2xl border border-cream-300 bg-white p-4 text-sm font-semibold hover:border-brand-400">{c.name}</Link>
          ))}
        </div>
      </section>

      <Block title="Promotions" href="/catalogue?promo=1">{sections.promotions.length ? <ProductGrid products={sections.promotions.slice(0, 4)} /> : <Empty />}</Block>
      <Block title="Nouveautés" href="/catalogue?sort=nouveautes">{sections.newest.length ? <ProductGrid products={sections.newest.slice(0, 4)} /> : <Empty />}</Block>
      <Block title="Produits locaux" href="/catalogue?origin=local">{sections.local.length ? <ProductGrid products={sections.local.slice(0, 4)} /> : <Empty />}</Block>
      <Block title="Produits importés" href="/catalogue?origin=imported">{sections.imported.length ? <ProductGrid products={sections.imported.slice(0, 4)} /> : <Empty />}</Block>
    </div>
  );
}

function Block({ title, href, children }: { title: string; href: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-4 flex items-end justify-between"><h2 className="font-serif text-2xl font-semibold">{title}</h2><Link href={href} className="text-sm font-semibold text-brand-700">Tout voir</Link></div>
      {children}
    </section>
  );
}
function Empty() {
  return <p className="rounded-2xl bg-white p-6 text-ink-600">Bientôt disponible.</p>;
}

