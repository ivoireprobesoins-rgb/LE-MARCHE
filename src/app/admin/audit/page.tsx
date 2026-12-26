import { requireStaff } from "@/lib/server/session";
import { listAudit } from "@/lib/data/audit";
import { Section, DataTable } from "@/components/ui";
export const dynamic = "force-dynamic";

export default async function AdminAudit() {
  await requireStaff("audit.view");
  const rows = listAudit(200);
  return (
    <Section title="Journal d'audit" subtitle="Opérations sensibles : catalogue, stock, commandes, paiements, rôles, réglages. Les secrets sont masqués.">
      <DataTable head={["Date", "Auteur", "Action", "Ressource", "Détail"]}>
        {rows.map((r) => (
          <tr key={r.id} className="align-top">
            <td className="whitespace-nowrap px-4 py-3">{new Date(r.created_at).toLocaleString("fr-FR", { timeZone: "Africa/Abidjan" })}</td>
            <td className="px-4 py-3">{r.actor_name ?? "système"}</td>
            <td className="px-4 py-3 font-mono text-xs">{r.action}</td>
            <td className="px-4 py-3">{r.resource_type} {r.resource_id ?? ""}</td>
            <td className="max-w-md break-all px-4 py-3 font-mono text-xs text-ink-600">{r.after_json ?? r.before_json ?? ""}</td>
          </tr>
        ))}
      </DataTable>
    </Section>
  );
}
