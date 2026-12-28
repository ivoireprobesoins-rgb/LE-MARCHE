import type { Metadata } from "next";
import { findOrderForTracking, getOrderHistory } from "@/lib/data/orders";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/rules/orders";
import { formatXof } from "@/lib/rules/money";
import { Card, btn, input, label } from "@/components/ui";
import { PageTitle } from "@/components/site";
export const metadata: Metadata = { title: "Suivi de commande" };
export const dynamic = "force-dynamic";

export default async function Suivi({ searchParams }: { searchParams: Promise<{ orderNumber?: string; phone?: string }> }) {
  const sp = await searchParams;
  const orderNumber = sp.orderNumber?.trim().toUpperCase() ?? "";
  const phone = sp.phone?.trim() ?? "";
  const order = orderNumber && phone ? findOrderForTracking(orderNumber, phone) : undefined;
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageTitle title="Suivre ma commande" intro="Renseignez votre numéro de commande et le téléphone utilisé lors de la commande." />
      <Card>
        <form method="get" className="grid gap-4 sm:grid-cols-2">
          <div><label className={label} htmlFor="orderNumber">Numéro de commande</label><input id="orderNumber" name="orderNumber" required placeholder="LMC-20261226-XXXXX" defaultValue={orderNumber} className={input} /></div>
          <div><label className={label} htmlFor="phone">Téléphone</label><input id="phone" name="phone" required inputMode="tel" defaultValue={phone} className={input} /></div>
          <div className="sm:col-span-2"><button className={btn.primary}>Voir le suivi</button></div>
        </form>
      </Card>
      {orderNumber && phone && !order && <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">Aucune commande ne correspond à ces informations.</p>}
      {order && (
        <Card className="space-y-4">
          <p className="font-serif text-xl font-semibold">Commande {order.order_number}</p>
          <p>Statut : <strong>{ORDER_STATUS_LABELS[order.status as OrderStatus]}</strong></p>
          <p>Total : {formatXof(order.grand_total)}</p>
          <ol className="space-y-2 border-l-2 border-brand-200 pl-4 text-sm">
            {getOrderHistory(order.id).map((h, i) => (
              <li key={i}><span className="font-medium">{ORDER_STATUS_LABELS[h.new_status as OrderStatus] ?? h.new_status}</span> <span className="text-ink-500">{new Date(h.created_at).toLocaleString("fr-FR", { timeZone: "Africa/Abidjan" })}</span></li>
            ))}
          </ol>
        </Card>
      )}
    </div>
  );
}
