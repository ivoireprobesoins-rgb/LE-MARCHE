import { ordersCsv } from "@/lib/data/reports";
import { requireApiPermission } from "@/lib/server/api-auth";
import { jsonError } from "@/lib/server/http";
export const dynamic = "force-dynamic";
/** Export CSV des commandes (?from=AAAA-MM-JJ&to=AAAA-MM-JJ). */
export async function GET(req: Request) {
  const auth = await requireApiPermission("reports.view");
  if (!auth.ok) return jsonError(auth.status, auth.message);
  const sp = new URL(req.url).searchParams;
  const from = sp.get("from") ? `${sp.get("from")}T00:00:00.000Z` : undefined;
  const to = sp.get("to") ? `${sp.get("to")}T23:59:59.999Z` : undefined;
  return new Response("\uFEFF" + ordersCsv(from, to), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="commandes.csv"' },
  });
}
