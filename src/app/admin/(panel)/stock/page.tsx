import { requireStaff } from "@/lib/server/session";
import { listStock, listWarehouses, listLots, listMovements } from "@/lib/data/inventory";
import { Flash, Section, DataTable, btn, input, label, Card, Badge } from "@/components/ui";
import { receiveStockAction, adjustStockAction } from "../actions";
export const dynamic = "force-dynamic";

export default async function AdminStock({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  await requireStaff("stock.manage");
  const stock = listStock();
  const warehouses = listWarehouses();
  const movements = listMovements(40);
  const lots = listLots(40);
  return (
    <div className="space-y-8">
      <Flash ok={sp.ok} err={sp.err} />
      <Section title="Niveaux de stock" subtitle="Quantités en unités de vente. Le disponible = physique − réservé − endommagé.">
        <DataTable head={["Produit / format", "SKU", "Entrepôt", "Physique", "Réservé", "Disponible", "Alerte"]}>
          {stock.map((s) => (
            <tr key={s.inventoryItemId}>
              <td className="px-4 py-3">{s.productName} <span className="text-ink-500">({s.variantLabel})</span></td>
              <td className="px-4 py-3">{s.sku}</td>
              <td className="px-4 py-3">{s.warehouseCode}</td>
              <td className="px-4 py-3">{s.onHand}</td>
              <td className="px-4 py-3">{s.reserved}</td>
              <td className="px-4 py-3 font-semibold">{s.sellable}</td>
              <td className="px-4 py-3">{s.sellable === 0 ? <Badge tone="red">Rupture</Badge> : s.isLow ? <Badge tone="gold">Bas</Badge> : <Badge tone="green">OK</Badge>}</td>
            </tr>
          ))}
        </DataTable>
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h3 className="mb-3 font-semibold">Réception (lot et péremption)</h3>
          <form action={receiveStockAction} className="grid gap-3 sm:grid-cols-2">
            <div><label className={label} htmlFor="r-var">ID variante (SKU)</label><input id="r-var" name="variantId" type="number" required className={input} /></div>
            <div><label className={label} htmlFor="r-wh">Entrepôt</label><select id="r-wh" name="warehouseId" className={input}>{warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></div>
            <div><label className={label} htmlFor="r-qty">Quantité</label><input id="r-qty" name="quantity" type="number" min={1} required className={input} /></div>
            <div><label className={label} htmlFor="r-lot">N° de lot</label><input id="r-lot" name="lotCode" required className={input} /></div>
            <div><label className={label} htmlFor="r-exp">Péremption</label><input id="r-exp" name="expiryDate" type="date" className={input} /></div>
            <div><label className={label} htmlFor="r-reason">Motif</label><input id="r-reason" name="reason" className={input} /></div>
            <div className="sm:col-span-2"><button className={btn.primary}>Enregistrer la réception</button></div>
          </form>
        </Card>
        <Card>
          <h3 className="mb-3 font-semibold">Ajustement d'inventaire</h3>
          <form action={adjustStockAction} className="grid gap-3 sm:grid-cols-2">
            <div><label className={label} htmlFor="a-var">ID variante (SKU)</label><input id="a-var" name="variantId" type="number" required className={input} /></div>
            <div><label className={label} htmlFor="a-wh">Entrepôt</label><select id="a-wh" name="warehouseId" className={input}>{warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></div>
            <div><label className={label} htmlFor="a-delta">Variation (+ ou −)</label><input id="a-delta" name="delta" type="number" required className={input} /></div>
            <div><label className={label} htmlFor="a-reason">Motif obligatoire</label><input id="a-reason" name="reason" required className={input} /></div>
            <div className="sm:col-span-2"><button className={btn.primary}>Journaliser l'ajustement</button></div>
          </form>
        </Card>
      </div>

      <Section title="Lots" subtitle={`${lots.length} lot(s) affiché(s)`}>
        <DataTable head={["Lot", "SKU", "Restant", "Péremption"]}>
          {lots.map((l) => (
            <tr key={l.id}><td className="px-4 py-3">{l.lot_code}</td><td className="px-4 py-3">{l.sku}</td><td className="px-4 py-3">{l.quantity_remaining}</td><td className="px-4 py-3">{l.expiry_date ?? "—"}</td></tr>
          ))}
        </DataTable>
      </Section>
      <Section title="Derniers mouvements">
        <DataTable head={["Date", "SKU", "Entrepôt", "Type", "Quantité", "Motif", "Par"]}>
          {movements.map((m) => (
            <tr key={m.id}><td className="px-4 py-3">{new Date(m.created_at).toLocaleString("fr-FR", { timeZone: "Africa/Abidjan" })}</td><td className="px-4 py-3">{m.sku}</td><td className="px-4 py-3">{m.warehouse_code}</td><td className="px-4 py-3">{m.movement_type}</td><td className="px-4 py-3">{m.quantity}</td><td className="px-4 py-3">{m.reason ?? ""}</td><td className="px-4 py-3">{m.actor_name ?? "système"}</td></tr>
          ))}
        </DataTable>
      </Section>
    </div>
  );
}
