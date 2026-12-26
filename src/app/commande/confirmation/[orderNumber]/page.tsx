import Link from "next/link";
import { getOrderByNumber } from "@/lib/data/orders";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/rules/orders";
import { Card } from "@/components/ui";
import { PageTitle } from "@/components/site";
export const dynamic = "force-dynamic";
export default async function Confirmation({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;
  const order = getOrderByNumber(orderNumber);
  if (!order) return <Card>Commande introuvable.</Card>;
  return (
    <div className="mx-auto max-w-xl">
      <PageTitle title="Merci pour votre commande !" />
      <Card className="space-y-3">
        <p>Numéro de commande : <strong>{order.order_number}</strong></p>
        <p>Statut : {ORDER_STATUS_LABELS[order.status as OrderStatus]}</p>
        <p className="text-sm text-ink-600">Conservez ce numéro et votre téléphone pour suivre votre commande.</p>
        <Link href={`/suivi?orderNumber=${order.order_number}`} className="inline-block font-semibold text-brand-700">Suivre ma commande</Link>
      </Card>
    </div>
  );
}
