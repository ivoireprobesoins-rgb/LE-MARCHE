import Link from "next/link";
import type { Metadata } from "next";
import { getCartLines, resolveCart } from "@/lib/data/cart";
import { cartOwner } from "@/lib/server/session";
import { PageTitle, Price } from "@/components/site";
import { CartEditor } from "@/components/CartEditor";
import { Card } from "@/components/ui";
import { plain } from "@/lib/server/plain";
export const metadata: Metadata = { title: "Panier" };
export const dynamic = "force-dynamic";

export default async function Panier() {
  const cart = resolveCart(await cartOwner(), { create: false });
  const lines = cart ? getCartLines(cart.id) : [];
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  return (
    <div>
      <PageTitle title="Votre panier" />
      {lines.length === 0 ? (
        <Card className="text-center">
          <p className="text-ink-600">Votre panier est vide.</p>
          <Link href="/catalogue" className="mt-4 inline-block font-semibold text-brand-700">Continuer mes achats</Link>
        </Card>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
          <CartEditor lines={plain(lines)} />
          <aside className="h-fit space-y-4 rounded-2xl bg-white p-5 shadow-card">
            <div className="flex justify-between"><span>Sous-total</span><Price amount={subtotal} /></div>
            <p className="text-xs text-ink-500">Frais de livraison, réduction et total exact sont recalculés à l'étape suivante, sur les prix du serveur.</p>
            <Link href="/commande" className="block rounded-xl bg-brand-500 px-4 py-3 text-center font-semibold text-white hover:bg-brand-600">Passer commande</Link>
          </aside>
        </div>
      )}
    </div>
  );
}
