import { requireStaff } from "@/lib/server/session";
import { dashboardKpis, topProducts } from "@/lib/data/reports";
import { formatXof } from "@/lib/rules/money";
import { Card, Section, DataTable, btn, input, label } from "@/components/ui";
export const dynamic = "force-dynamic";

export default async function AdminRapports({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const sp = await searchParams;
  await requireStaff("reports.view");
  const k = dashboardKpis(new Date().toISOString().slice(0, 10));
  const top = topProducts(20);
  return (
    <div className="space-y-8">
      <Section title="Rapports" subtitle="Chiffres sur 30 jours. Les annulations et remboursements sont inclus.">
        <div className="grid gap-4 sm:grid-cols-3">
          <Card><p className="text-sm text-ink-500">Chiffre d'affaires</p><p className="text-2xl font-bold">{formatXof(k.last30Days.revenueXof)}</p></Card>
          <Card><p className="text-sm text-ink-500">Commandes</p><p className="text-2xl font-bold">{k.last30Days.orders}</p></Card>
          <Card><p className="text-sm text-ink-500">Taux d'annulation</p><p className="text-2xl font-bold">{k.last30Days.cancellationRate} %</p></Card>
        </div>
      </Section>
      <Section title="Meilleures ventes">
        <DataTable head={["Produit", "Quantité", "Chiffre d'affaires"]}>
          {top.map((t, i) => <tr key={i}><td className="px-4 py-3">{t.name}</td><td className="px-4 py-3">{t.quantity}</td><td className="px-4 py-3">{formatXof(t.revenue)}</td></tr>)}
        </DataTable>
      </Section>
      <Section title="Export des commandes (CSV)">
        <Card>
          <form className="flex flex-wrap items-end gap-3" action="/api/v1/admin/reports/orders" method="get">
            <div><label className={label} htmlFor="from">Du</label><input id="from" type="date" name="from" defaultValue={sp.from} className={input} /></div>
            <div><label className={label} htmlFor="to">Au</label><input id="to" type="date" name="to" defaultValue={sp.to} className={input} /></div>
            <button className={btn.primary}>Télécharger le CSV</button>
          </form>
        </Card>
      </Section>
    </div>
  );
}
