import { notFound } from "next/navigation";
import { getVersion, parseBlocks } from "@/lib/data/cms";
import { requireStaff } from "@/lib/server/session";
import { CmsBlocks } from "@/components/CmsBlocks";
export const dynamic = "force-dynamic";

/** Aperçu d'une version (brouillon ou historique), réservé au personnel habilité. */
export default async function Apercu({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("cms.edit");
  const { id } = await params;
  const v = getVersion(Number(id));
  if (!v) notFound();
  return (
    <div className="mx-auto max-w-3xl space-y-6 rounded-2xl bg-white p-8">
      <p className="rounded-lg bg-gold-100 p-2 text-sm">Aperçu interne : version {v.version_number} (non publique si elle n'est pas publiée).</p>
      <h1 className="font-serif text-3xl font-semibold">{v.title}</h1>
      <CmsBlocks blocks={parseBlocks(v.content_json)} />
    </div>
  );
}
