import type { Metadata } from "next";
import { availableOptions } from "@/lib/data/delivery";
import { currentUser } from "@/lib/server/session";
import { PageTitle } from "@/components/site";
import { plain } from "@/lib/server/plain";
import { CheckoutForm } from "@/components/CheckoutForm";
import { getCartLines, resolveCart } from "@/lib/data/cart";
import { cartOwner } from "@/lib/server/session";
import Link from "next/link";
export const metadata: Metadata = { title: "Commande" };
export const dynamic = "force-dynamic";

export default async function Commande() {
  const owner = await cartOwner();
  const cart = resolveCart(owner, { create: false });
  const lines = cart ? getCartLines(cart.id) : [];
  if (lines.length === 0) {
    return <div><PageTitle title="Commande" /><p className="rounded-2xl bg-white p-6">Votre panier est vide. <Link className="font-semibold text-brand-700" href="/catalogue">Parcourir le catalogue</Link></p></div>;
  }
  const options = availableOptions();
  const user = await currentUser();
  return (
    <div>
      <PageTitle title="Finaliser la commande" intro="Le total est recalculé par le serveur avant validation." />
      <CheckoutForm
        zones={plain(options.zones.map((z) => ({ id: z.id, label: z.label })))}
        methods={plain(options.methods)}
        prefill={{ fullName: user?.fullName ?? "", email: user?.email ?? "", phone: user?.phone ?? "" }}
        isLoggedIn={Boolean(user)}
      />
    </div>
  );
}
