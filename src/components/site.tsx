import Link from "next/link";
import type { ReactNode } from "react";
import { formatXof } from "@/lib/rules/money";
import { ProductCard } from "@/components/ProductCard";
import type { ProductCard as ProductCardT } from "@/lib/data/catalog";

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 ${className}`}>{children}</div>;
}

export function PageTitle({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="mb-8">
      <h1 className="font-serif text-3xl font-semibold text-ink-900 sm:text-4xl">{title}</h1>
      {intro && <p className="mt-2 max-w-2xl text-ink-600">{intro}</p>}
    </div>
  );
}

export function ProductGrid({ products }: { products: ProductCardT[] }) {
  if (products.length === 0) return <p className="rounded-2xl bg-white p-8 text-center text-ink-600">Aucun produit ne correspond à votre sélection.</p>;
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
      {products.map((p) => <ProductCard key={p.id} p={p} />)}
    </div>
  );
}

export function Price({ amount, className = "" }: { amount: number; className?: string }) {
  return <span className={`font-semibold tabular-nums ${className}`}>{formatXof(amount)}</span>;
}

export function Pagination({ basePath, params, page, total, pageSize }: { basePath: string; params: Record<string, string>; page: number; total: number; pageSize: number }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const href = (p: number) => `${basePath}?${new URLSearchParams({ ...params, page: String(p) }).toString()}`;
  return (
    <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Pagination">
      {page > 1 && <Link className="rounded-xl border px-4 py-2 text-sm" href={href(page - 1)}>Précédent</Link>}
      <span className="text-sm text-ink-600">Page {page} sur {pages}</span>
      {page < pages && <Link className="rounded-xl border px-4 py-2 text-sm" href={href(page + 1)}>Suivant</Link>}
    </nav>
  );
}

export function SiteFooter({ name, phone, email, address, hours }: { name: string; phone: string; email: string; address: string; hours: string }) {
  return (
    <footer className="mt-16 bg-ink-900 text-cream-100">
      <Container className="grid gap-8 py-10 md:grid-cols-3">
        <div>
          <p className="font-serif text-xl">{name}</p>
          <p className="mt-2 text-sm text-cream-300">Épicerie locale et importée, livrée chez vous en Côte d'Ivoire.</p>
        </div>
        <div className="text-sm">
          <p className="font-semibold">Nous joindre</p>
          <p className="mt-2">{phone}</p>
          <p>{email}</p>
          <p>{hours}</p>
        </div>
        <div className="text-sm">
          <p className="font-semibold">Informations</p>
          <ul className="mt-2 space-y-1">
            <li><Link href="/pages/mentions-legales">Mentions légales</Link></li>
            <li><Link href="/pages/cgv">Conditions générales de vente</Link></li>
            <li><Link href="/suivi">Suivre ma commande</Link></li>
            <li className="text-cream-300">{address}</li>
          </ul>
        </div>
      </Container>
    </footer>
  );
}
