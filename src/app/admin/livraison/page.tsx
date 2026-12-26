import { requireStaff } from "@/lib/server/session";
import { listZones, listMethods } from "@/lib/data/delivery";
import { listPaymentMethods } from "@/lib/data/settings";
import { Flash, Section, DataTable, btn, Badge } from "@/components/ui";
import { zoneStatusAction, methodStatusAction, paymentToggleAction } from "../actions";
export const dynamic = "force-dynamic";

/** Une ville n'est activée que si elle est couverte : aucune zone n'est ouverte par défaut hors Abidjan. */
export default async function AdminLivraison({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const user = await requireStaff("delivery.manage");
  const zones = listZones();
  const methods = listMethods();
  const payments = listPaymentMethods();
  const canPay = user.permissions.has("settings.manage");
  return (
    <div className="space-y-8">
      <Flash ok={sp.ok} err={sp.err} />
      <Section title="Zones de livraison" subtitle="Seules les zones couvertes peuvent être activées.">
        <DataTable head={["Ville", "Libellé", "Statut", "Action"]}>
          {zones.map((z) => (
            <tr key={z.id}>
              <td className="px-4 py-3">{z.city}</td><td className="px-4 py-3">{z.label}</td>
              <td className="px-4 py-3"><Badge tone={z.status === "active" ? "green" : "neutral"}>{z.status === "active" ? "Active" : "Inactive"}</Badge></td>
              <td className="px-4 py-3">
                <form action={zoneStatusAction}><input type="hidden" name="zoneId" value={z.id} /><input type="hidden" name="status" value={z.status === "active" ? "inactive" : "active"} /><button className={btn.smallGhost}>{z.status === "active" ? "Désactiver" : "Activer"}</button></form>
              </td>
            </tr>
          ))}
        </DataTable>
      </Section>
      <Section title="Modes de livraison">
        <DataTable head={["Code", "Libellé", "Mode", "Statut", "Action"]}>
          {methods.map((m) => (
            <tr key={m.id}>
              <td className="px-4 py-3">{m.code}</td><td className="px-4 py-3">{m.label}</td><td className="px-4 py-3">{m.mode}</td>
              <td className="px-4 py-3">{m.status}</td>
              <td className="px-4 py-3"><form action={methodStatusAction}><input type="hidden" name="methodId" value={m.id} /><input type="hidden" name="status" value={m.status === "active" ? "inactive" : "active"} /><button className={btn.smallGhost}>{m.status === "active" ? "Désactiver" : "Activer"}</button></form></td>
            </tr>
          ))}
        </DataTable>
      </Section>
      {canPay && (
        <Section title="Moyens de paiement" subtitle="Un moyen en ligne reste désactivé tant que le contrat du prestataire n'est pas en place.">
          <DataTable head={["Moyen", "Prestataire", "Statut", "Action"]}>
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3">{p.label}</td><td className="px-4 py-3">{p.provider}</td>
                <td className="px-4 py-3"><Badge tone={p.enabled ? "green" : "neutral"}>{p.enabled ? "Activé" : "Désactivé"}</Badge></td>
                <td className="px-4 py-3"><form action={paymentToggleAction}><input type="hidden" name="code" value={p.code} /><input type="hidden" name="enabled" value={p.enabled ? "0" : "1"} /><button className={btn.smallGhost}>{p.enabled ? "Désactiver" : "Activer"}</button></form></td>
              </tr>
            ))}
          </DataTable>
        </Section>
      )}
    </div>
  );
}
