import { importTemplateCsv } from "@/lib/rules/import-catalog";
import { requireApiPermission } from "@/lib/server/api-auth";
import { jsonError } from "@/lib/server/http";
export const dynamic = "force-dynamic";
export async function GET() {
  const auth = await requireApiPermission("import.manage");
  if (!auth.ok) return jsonError(auth.status, auth.message);
  return new Response("\uFEFF" + importTemplateCsv(), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="modele-import-produits.csv"' },
  });
}
