import { requireStaff } from "@/lib/server/session";
import { listOrdersAdmin, listRefunds } from "@/lib/data/orders";
import { ORDER_STATUSES, ORDER_STATUS_LABELS, TRANSITIONS, type OrderStatus } from "@/lib/rules/orders";
import { formatXof } from "@/lib/rules/money";
import { Flash, Section, DataTable, btn, input, Card } from "@/components/ui";
import { orderStatusAction, refundCompleteAction } from "../actions";
export const dynamic = "force-dynamic";

export default async function AdminCommandes({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string; status?: string }> }) {
  const sp = await searchParams;
  const user = await requireStaff("orders.view");
  const status = ORDER_STATUSES.includes(sp.status as OrderStatus) ? (sp.status as OrderStatus) : undefined;
  const orders = listOrdersAdmin(status);
  const refunds = user.permissions.has("refunds.manage") ? listRefunds() : [];
  return (
    <div className="space-y-8">
      <Flash ok={sp.ok} err={sp.err} />
      <Section title="Commandes" action={<form className="flex gap-2"><select name="status" defaultValue={sp.status ?? ""} className={input}><option value="">Tous les statuts</option>{ORDER_STATUSES.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABELS[s]}</option>)}</select><button className={btn.smallGhost}>Filtrer</button></form>}>
        <DataTable head={["Commande", "Client", "Total", "Statut", "Changer le statut"]}>
          {orders.map((o) => {
            const next = TRANSITIONS[o.status as OrderStatus] ?? [];
            return (
              <tr key={o.id} className="align-top">
                <td className="px-4 py-3 font-medium">{o.order_number}<div className="text-xs text-ink-500">{new Date(o.created_at).toLocaleString("fr-FR", { timeZone: "Africa/Abidjan" })}</div></td>
                <td className="px-4 py-3">{o.customer_name}<div className="text-xs text-ink-500">{o.customer_phone}</div></td>
                <td className="px-4 py-3">{formatXof(o.grand_total)}<div className="text-xs text-ink-500">{o.payment_status}</div></td>
                <td className="px-4 py-3">{ORDER_STATUS_LABELS[o.status as OrderStatus]}</td>
                <td className="px-4 py-3">
                  {user.permissions.has("orders.manage") && next.length > 0 ? (
                    <form action={orderStatusAction} className="flex flex-wrap gap-2">
                      <input type="hidden" name="orderId" value={o.id} />
                      <select name="status" aria-label={`Nouveau statut de ${o.order_number}`} className="rounded-lg border px-2 py-1 text-xs">{next.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABELS[s]}</option>)}</select>
                      <input name="note" placeholder="Note (facultatif)" className="w-40 rounded-lg border px-2 py-1 text-xs" />
                      <button className={btn.smallGhost}>Appliquer</button>
                    </form>
                  ) : <span className="text-xs text-ink-500">—</span>}
                </td>
              </tr>
            );
          })}
        </DataTable>
      </Section>
      {refunds.length > 0 && (
        <Section title="Remboursements" subtitle="Un remboursement demandé doit être confirmé par une personne autorisée.">
          <DataTable head={["Commande", "Montant", "Motif", "Statut", "Action"]}>
            {refunds.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3">{r.order_number}</td>
                <td className="px-4 py-3">{formatXof(r.amount)}</td>
                <td className="px-4 py-3">{r.reason}</td>
                <td className="px-4 py-3">{r.status}</td>
                <td className="px-4 py-3">{r.status === "requested" && (
                  <form action={refundCompleteAction}><input type="hidden" name="refundId" value={r.id} /><button className={btn.smallGhost}>Confirmer le remboursement</button></form>
                )}</td>
              </tr>
            ))}
          </DataTable>
        </Section>
      )}
      <Card className="text-sm text-ink-600">Les factures sont émises automatiquement à la confirmation. Consultez-les depuis le compte client ou la page facture.</Card>
    </div>
  );
}
