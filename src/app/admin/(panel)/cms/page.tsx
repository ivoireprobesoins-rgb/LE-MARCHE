import Link from "next/link";
import { requireStaff } from "@/lib/server/session";
import { listPages, getPageById, listVersions, parseBlocks } from "@/lib/data/cms";
import { blocksToEditorText } from "@/lib/rules/cms";
import { Flash, Section, Card, btn, input, label, DataTable, Badge } from "@/components/ui";
import { cmsCreateAction, cmsSaveAction, cmsPublishAction, cmsUnpublishAction, cmsRestoreAction } from "../actions";
export const dynamic = "force-dynamic";

/**
 * Éditeur CMS : texte structuré (pas de HTML libre). Format des blocs :
 * « ## Titre », « ### Sous-titre », paragraphes, « - élément » (listes), « [Libellé](/chemin) » (bouton),
 * « Q: question » / « R: réponse » (FAQ). Voir l'aide sous l'éditeur.
 */
export default async function AdminCms({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string; page?: string; preview?: string }> }) {
  const sp = await searchParams;
  const user = await requireStaff("cms.edit");
  const pages = listPages();
  const pageId = Number(sp.page);
  const page = pageId ? getPageById(pageId) : undefined;
  const draftVersion = page?.draft_version_id ? listVersions(page.id).find((v) => v.id === page.draft_version_id) : undefined;
  const editing = draftVersion ?? (page ? listVersions(page.id)[0] : undefined);
  return (
    <div className="space-y-8">
      <Flash ok={sp.ok} err={sp.err} />
      <Section title="Pages du site" subtitle="Seule la version publiée est visible en ligne. Les brouillons se prévisualisent ici.">
        <DataTable head={["Titre", "Adresse", "Statut", ""]}>
          {pages.map((p) => (
            <tr key={p.id}>
              <td className="px-4 py-3">{p.title}</td>
              <td className="px-4 py-3">/pages/{p.slug}</td>
              <td className="px-4 py-3"><Badge tone={p.status === "published" ? "green" : "neutral"}>{p.status === "published" ? "Publiée" : p.status === "archived" ? "Archivée" : "Brouillon"}</Badge></td>
              <td className="px-4 py-3"><Link className="font-semibold text-brand-700" href={`/admin/cms?page=${p.id}`}>Éditer</Link></td>
            </tr>
          ))}
        </DataTable>
        {user.permissions.has("cms.edit") && (
          <Card>
            <form action={cmsCreateAction} className="flex flex-wrap items-end gap-3">
              <div><label className={label} htmlFor="n-title">Titre de la nouvelle page</label><input id="n-title" name="title" required className={input} /></div>
              <div><label className={label} htmlFor="n-slug">Adresse (facultatif)</label><input id="n-slug" name="slug" pattern="[a-z0-9-]+" className={input} /></div>
              <button className={btn.primary}>Créer en brouillon</button>
            </form>
          </Card>
        )}
      </Section>

      {page && editing && (
        <Section title={`Éditer : ${page.title}`} subtitle={`Brouillon v${editing.version_number}. Publier crée une version publiée restaurable.`}>
          <Card>
            <form action={cmsSaveAction} className="space-y-4">
              <input type="hidden" name="pageId" value={page.id} />
              <div><label className={label} htmlFor="title">Titre</label><input id="title" name="title" defaultValue={editing.title} required className={input} /></div>
              <div><label className={label} htmlFor="content">Contenu</label><textarea id="content" name="content" rows={14} defaultValue={blocksToEditorText(parseBlocks(editing.content_json))} className={`${input} font-mono text-xs`} /></div>
              <p className="text-xs text-ink-500">Syntaxe : « ## Titre », « ### Sous-titre », « - élément » pour une liste, « [Libellé](/chemin) » pour un bouton, « Q: » et « R: » pour la FAQ, ligne vide entre les blocs. Aucun code HTML n'est accepté.</p>
              <div><label className={label} htmlFor="note">Note de version</label><input id="note" name="note" className={input} /></div>
              {user.permissions.has("cms.edit") && <button className={btn.primary}>Enregistrer le brouillon</button>}
            </form>
            <div className="mt-4 flex flex-wrap gap-3 border-t pt-4">
              <Link className={btn.smallGhost} href={`/admin/cms/apercu/${editing.id}`} target="_blank">Prévisualiser le brouillon</Link>
              <Link className={btn.smallGhost} href={`/pages/${page.slug}`} target="_blank">Voir la version publiée</Link>
              {user.permissions.has("cms.publish") && (
                <form action={cmsPublishAction}><input type="hidden" name="pageId" value={page.id} /><button className={btn.small}>Publier le brouillon</button></form>
              )}
              {user.permissions.has("cms.publish") && page.status === "published" && (
                <form action={cmsUnpublishAction}><input type="hidden" name="pageId" value={page.id} /><button className={btn.smallGhost}>Dépublier</button></form>
              )}
            </div>
          </Card>
          <Card>
            <h3 className="mb-3 font-semibold">Historique des versions</h3>
            <ul className="divide-y text-sm">
              {listVersions(page.id).map((v) => (
                <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span>v{v.version_number} · {v.title} · {new Date(v.created_at).toLocaleString("fr-FR", { timeZone: "Africa/Abidjan" })} {v.id === page.published_version_id ? <Badge tone="green">publiée</Badge> : null}</span>
                  {user.permissions.has("cms.publish") && v.id !== page.published_version_id && (
                    <form action={cmsRestoreAction}><input type="hidden" name="pageId" value={page.id} /><input type="hidden" name="versionId" value={v.id} /><button className={btn.smallGhost}>Restaurer en brouillon</button></form>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        </Section>
      )}
    </div>
  );
}
