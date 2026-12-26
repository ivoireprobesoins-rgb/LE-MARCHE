import { requireStaff } from "@/lib/server/session";
import { dashboardKpis, topProducts } from "@/lib/data/reports";
import { listCategories } from "@/lib/data/catalog";
import { expiringLots } from "@/lib/data/inventory";
import { formatXof } from "@/lib/rules/money";
import { ORDER_STATUS_LABELS, ORDER_STATUSES } from "@/lib/rules/orders";
import { Card, Flash, Section } from "@/components/ui";
export const dynamic = "force-dynamic";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  const sp = await searchParams;
  const user = await requireStaff();
  if (!user.permissions.has("dashboard.view")) return <Card>Votre rôle ne donne pas accès au tableau de bord. Utilisez le menu pour les modules autorisés.</Card>;
  const k = dashboardKpis(new Date().toISOString().slice(0, 10));
  const top = topProducts(5);
  return (
    <div className="space-y-8">
      <Flash err={sp.err} />
      <Section title="Tableau de bord" subtitle="30 derniers jours">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card><p className="text-sm text-ink-500">Commandes</p><p className="text-2xl font-bold">{k.last30Days.orders}</p></Card>
          <Card><p className="text-sm text-ink-500">Chiffre d'affaires</p><p className="text-2xl font-bold">{formatXof(k.last30Days.revenueXof)}</p></Card>
          <Card><p className="text-sm text-ink-500">Panier moyen</p><p className="text-2xl font-bold">{formatXof(k.last30Days.averageBasketXof)}</p></Card>
          <Card><p className="text-sm text-ink-500">Annulations</p><p className="text-2xl font-bold">{k.last30Days.cancellationRate} %</p></Card>
        </div>
      </Section>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card><p className="text-sm text-ink-500">Ruptures</p><p className="text-2xl font-bold">{k.stock.outOfStock}</p></Card>
        <Card><p className="text-sm text-ink-500">Stock bas</p><p className="text-2xl font-bold">{k.stock.lowStock}</p></Card>
        <Card><p className="text-sm text-ink-500">Lots proches de la péremption (7 j)</p><p className="text-2xl font-bold">{k.stock.expiringWithin7Days}</p></Card>
        <Card><p className="text-sm text-ink-500">Remboursements à confirmer</p><p className="text-2xl font-bold">{k.refundsPending}</p></Card>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h3 className="mb-3 font-semibold">Commandes par statut</h3>
          <ul className="space-y-1 text-sm">{ORDER_STATUSES.map((s) => <li key={s} className="flex justify-between"><span>{ORDER_STATUS_LABELS[s]}</span><span>{k.byStatus[s] ?? 0}</span></li>)}</ul>
        </Card>
        <Card>
          <h3 className="mb-3 font-semibold">Meilleures ventes</h3>
          {top.length === 0 ? <p className="text-sm text-ink-500">Pas encore de ventes.</p> : (
            <ul className="space-y-1 text-sm">{top.map((t, i) => <li key={i} className="flex justify-between gap-2"><span>{t.name}</span><span>{t.quantity} · {formatXof(t.revenue)}</span></li>)}</ul>
          )}
        </Card>
      </div>
      <p className="text-xs text-ink-500">Rayons : {listCategories().length} familles. Lots à péremption dans 7 jours : {expiringLots(7, new Date().toISOString().slice(0, 10)).length}.</p>
    </div>
  );
}
