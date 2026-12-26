import { notFound } from "next/navigation";
import { getInvoice, getOrderByNumber } from "@/lib/data/orders";
import { currentUser } from "@/lib/server/session";
import { formatXof } from "@/lib/rules/money";
import { PrintButton } from "@/components/PrintButton";
export const dynamic = "force-dynamic";

type Snap = {
  seller: { name: string; address: string; phone: string; email: string };
  order: { orderNumber: string; createdAt: string; paymentMethod: string; subtotal: number; discountTotal: number; deliveryFee: number; taxTotal: number; grandTotal: number; couponCode: string | null };
  customer: { name: string; email: string | null; phone: string };
  lines: { name: string; variant: string; quantity: number; unitPrice: number; lineTotal: number }[];
};

/** Facture : visible par le client propriétaire de la commande ou par le personnel autorisé (orders.view). */
export default async function Facture({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;
  const order = getOrderByNumber(orderNumber);
  const user = await currentUser();
  if (!order) notFound();
  const allowed = user && (order.user_id === user.id || user.permissions.has("orders.view"));
  const invoice = getInvoice(order.id);
  if (!allowed || !invoice) notFound();
  const s = JSON.parse(invoice.snapshot_json) as Snap;
  return (
    <article className="mx-auto max-w-3xl space-y-8 rounded-2xl bg-white p-8 shadow-card print:shadow-none">
      <div className="no-print flex justify-end"><PrintButton /></div>
      <header className="flex flex-wrap justify-between gap-6">
        <div>
          <p className="font-serif text-2xl font-semibold">{s.seller.name}</p>
          <p className="text-sm text-ink-600">{s.seller.address}<br />{s.seller.phone} · {s.seller.email}</p>
        </div>
        <div className="text-right text-sm">
          <p className="text-lg font-semibold">Facture {invoice.invoice_number}</p>
          <p>Commande {s.order.orderNumber}</p>
          <p>Émise le {new Date(invoice.issued_at).toLocaleDateString("fr-FR", { timeZone: "Africa/Abidjan" })}</p>
        </div>
      </header>
      <section className="text-sm">
        <p className="font-semibold">Client</p>
        <p>{s.customer.name} · {s.customer.phone}{s.customer.email ? ` · ${s.customer.email}` : ""}</p>
      </section>
      <table className="w-full text-sm">
        <thead className="border-b text-left"><tr><th className="py-2">Produit</th><th>Qté</th><th className="text-right">PU</th><th className="text-right">Montant</th></tr></thead>
        <tbody>
          {s.lines.map((l, i) => (
            <tr key={i} className="border-b"><td className="py-2">{l.name} <span className="text-ink-500">({l.variant})</span></td><td>{l.quantity}</td><td className="text-right">{formatXof(l.unitPrice)}</td><td className="text-right">{formatXof(l.lineTotal)}</td></tr>
          ))}
        </tbody>
      </table>
      <dl className="ml-auto w-full max-w-xs space-y-1 text-sm">
        <div className="flex justify-between"><dt>Sous-total</dt><dd>{formatXof(s.order.subtotal)}</dd></div>
        {s.order.discountTotal > 0 && <div className="flex justify-between"><dt>Réduction{s.order.couponCode ? ` (${s.order.couponCode})` : ""}</dt><dd>−{formatXof(s.order.discountTotal)}</dd></div>}
        <div className="flex justify-between"><dt>Livraison</dt><dd>{formatXof(s.order.deliveryFee)}</dd></div>
        <div className="flex justify-between"><dt>Dont TVA</dt><dd>{formatXof(s.order.taxTotal)}</dd></div>
        <div className="flex justify-between border-t pt-2 text-base font-bold"><dt>Total TTC</dt><dd>{formatXof(s.order.grandTotal)}</dd></div>
      </dl>
    </article>
  );
}
