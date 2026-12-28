import { requireStaff } from "@/lib/server/session";
import { listImportJobs, getImportJob } from "@/lib/data/imports";
import { Card, Flash, Section, DataTable, btn, Badge } from "@/components/ui";
import { importCommitAction, importUploadAction } from "../actions";
import type { ImportReport } from "@/lib/rules/import-catalog";
export const dynamic = "force-dynamic";

/** Étape 1 : envoi du fichier (validation seule). Étape 2 : confirmation de l'import après rapport. */
export default async function AdminImport({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string; job?: string }> }) {
  const sp = await searchParams;
  await requireStaff("import.manage");
  const jobs = listImportJobs();
  const current = sp.job ? getImportJob(Number(sp.job)) : undefined;
  const report = current ? (JSON.parse(current.report_json) as ImportReport) : null;
  return (
    <div className="space-y-8">
      <Flash ok={sp.ok} err={sp.err} />
      <Section title="Import du catalogue" subtitle="CSV ou Excel (.xlsx). Aucune donnée n'est modifiée avant votre confirmation." action={<a className={btn.smallGhost} href="/api/v1/admin/products/import/template">Télécharger le modèle CSV</a>}>
        <Card>
          <form action={importUploadAction} encType="multipart/form-data" className="flex flex-wrap items-end gap-3">
            <div><label htmlFor="file" className="mb-1 block text-sm font-medium">Fichier (5 Mo max, 5 000 lignes max)</label><input id="file" name="file" type="file" accept=".csv,.xlsx" required className="text-sm" /></div>
            <button className={btn.primary}>Analyser le fichier</button>
          </form>
          <p className="mt-3 text-xs text-ink-500">Colonnes obligatoires et unités contrôlées (kg, g, L, cl, ml, pièce). 1 L n'est jamais converti en 1 kg. Les doublons de SKU ou de code-barres sont signalés.</p>
        </Card>
      </Section>

      {current && report && (
        <Section title={`Rapport · ${current.filename}`} subtitle={`${report.totalRows} ligne(s) · ${report.acceptedRows} acceptée(s) · ${report.rejectedRows} rejetée(s) · ${report.createCount} création(s) · ${report.updateCount} mise(s) à jour`}>
          <Card className="space-y-4">
            {report.rejected.length > 0 && (
              <div>
                <p className="font-semibold text-red-800">Lignes rejetées</p>
                <ul className="mt-2 list-disc pl-5 text-sm">{report.rejected.slice(0, 50).map((r) => <li key={r.line}>Ligne {r.line} : {r.errors.map((e) => e.message).join(" ; ")}</li>)}</ul>
              </div>
            )}
            {report.warnings.length > 0 && (
              <div>
                <p className="font-semibold text-gold-800">Avertissements</p>
                <ul className="mt-2 list-disc pl-5 text-sm">{report.warnings.slice(0, 50).map((w, i) => <li key={i}>Ligne {w.line} : {w.message}</li>)}</ul>
              </div>
            )}
            {current.status === "validated" && (
              <form action={importCommitAction} className="flex flex-wrap items-center gap-4">
                <input type="hidden" name="jobId" value={current.id} />
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="publishValid" value="1" defaultChecked /> Publier les produits valides</label>
                <button className={btn.primary} disabled={report.acceptedRows === 0}>Confirmer l'import</button>
              </form>
            )}
            {current.status !== "validated" && <p className="text-sm text-ink-600">Import déjà traité (statut : {current.status}).</p>}
          </Card>
        </Section>
      )}

      <Section title="Historique des imports">
        <DataTable head={["Fichier", "Date", "Lignes", "Statut"]}>
          {jobs.map((j) => (
            <tr key={j.id}>
              <td className="px-4 py-3"><a className="font-medium text-brand-700" href={`/admin/import?job=${j.id}`}>{j.filename}</a></td>
              <td className="px-4 py-3">{new Date(j.created_at).toLocaleString("fr-FR", { timeZone: "Africa/Abidjan" })}</td>
              <td className="px-4 py-3">{j.accepted_rows} / {j.total_rows}</td>
              <td className="px-4 py-3"><Badge>{j.status}</Badge></td>
            </tr>
          ))}
        </DataTable>
      </Section>
    </div>
  );
}
