import Link from "next/link";
import type { Metadata } from "next";
import { currentUser } from "@/lib/server/session";
import { listOrdersForUser } from "@/lib/data/orders";
import { listAddresses } from "@/lib/data/users";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/rules/orders";
import { formatXof } from "@/lib/rules/money";
import { Card } from "@/components/ui";
import { PageTitle } from "@/components/site";
import { LoginForm, RegisterForm, LogoutButton } from "@/components/AuthForms";
export const metadata: Metadata = { title: "Mon compte" };
export const dynamic = "force-dynamic";

export default async function Compte() {
  const user = await currentUser();
  if (!user) {
    return (
      <div>
        <PageTitle title="Mon compte" intro="Connectez-vous pour retrouver vos commandes et vos adresses." />
        <div className="grid gap-8 md:grid-cols-2">
          <Card><h2 className="mb-4 font-serif text-xl font-semibold">Déjà client</h2><LoginForm /></Card>
          <Card><h2 className="mb-4 font-serif text-xl font-semibold">Créer un compte</h2><RegisterForm /></Card>
        </div>
      </div>
    );
  }
  const orders = listOrdersForUser(user.id);
  const addresses = listAddresses(user.id);
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageTitle title={`Bonjour ${user.fullName}`} intro={user.email} />
        <LogoutButton />
      </div>
      <Card>
        <h2 className="mb-3 font-serif text-xl font-semibold">Mes commandes</h2>
        {orders.length === 0 ? <p className="text-ink-600">Aucune commande pour le moment.</p> : (
          <ul className="divide-y">
            {orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <span><strong>{o.order_number}</strong> · {new Date(o.created_at).toLocaleDateString("fr-FR", { timeZone: "Africa/Abidjan" })}</span>
                <span>{ORDER_STATUS_LABELS[o.status as OrderStatus]} · {formatXof(o.grand_total)}</span>
                <Link className="font-semibold text-brand-700" href={`/commandes/${o.order_number}/facture`}>Facture</Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card>
        <h2 className="mb-3 font-serif text-xl font-semibold">Mes adresses</h2>
        {addresses.length === 0 ? <p className="text-ink-600">Aucune adresse enregistrée. Vous pouvez en saisir une lors de votre commande.</p> : (
          <ul className="space-y-2 text-sm">{addresses.map((a) => <li key={a.id}>{a.label} : {a.recipient}, {a.address_line}, {a.city}</li>)}</ul>
        )}
      </Card>
    </div>
  );
}
