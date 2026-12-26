import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { getSiteSettings, getMenu } from "@/lib/data/settings";
import { currentUser, cartOwner } from "@/lib/server/session";
import { cartCount } from "@/lib/data/cart";
import { SiteFooter, Container } from "@/components/site";
import { Assistant } from "@/components/Assistant";
import { SearchBox } from "@/components/SearchBox";

export const metadata: Metadata = {
  title: { default: "LE MARCHÉ CHEZ MOI", template: "%s · LE MARCHÉ CHEZ MOI" },
  description: "Épicerie en ligne : produits locaux et importés, livrés chez vous en Côte d'Ivoire.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1f5d3a" };
export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const site = getSiteSettings();
  const menu = getMenu();
  const user = await currentUser();
  const count = cartCount(await cartOwner());
  return (
    <html lang="fr">
      <body className="flex min-h-screen flex-col">
        <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:p-2">Aller au contenu</a>
        <header className="sticky top-0 z-40 border-b border-cream-300 bg-cream-100/95 backdrop-blur">
          <Container className="flex flex-wrap items-center gap-3 py-3">
            <Link href="/" className="font-serif text-xl font-semibold text-brand-700">LE MARCHÉ CHEZ MOI</Link>
            <SearchBox />
            <nav className="order-last flex w-full flex-wrap gap-x-5 gap-y-1 text-sm text-ink-700 lg:order-none lg:w-auto" aria-label="Navigation principale">
              {menu.map((m) => <Link key={m.href + m.label} href={m.href} className="hover:text-brand-700">{m.label}</Link>)}
            </nav>
            <div className="ml-auto flex items-center gap-3 text-sm">
              <Link href="/compte" className="hover:text-brand-700">{user ? `Bonjour ${user.fullName.split(" ")[0]}` : "Connexion"}</Link>
              <Link href="/panier" className="rounded-xl bg-brand-500 px-3 py-2 font-semibold text-white hover:bg-brand-600">Panier ({count})</Link>
            </div>
          </Container>
        </header>
        <main id="contenu" className="flex-1 py-8">
          <Container>{children}</Container>
        </main>
        <SiteFooter name={site.siteName} phone={site.phone} email={site.email} address={site.address} hours={site.hours} />
        <Assistant />
      </body>
    </html>
  );
}
