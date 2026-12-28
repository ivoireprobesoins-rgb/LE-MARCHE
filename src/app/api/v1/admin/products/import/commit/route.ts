import { commitImportJob } from "@/lib/data/imports";
import { requireApiPermission } from "@/lib/server/api-auth";
import { handleError, jsonError, jsonOk, readJson } from "@/lib/server/http";
export const dynamic = "force-dynamic";
/** POST { jobId, publishValid } : import final transactionnel après validation. */
export async function POST(req: Request) {
  try {
    const auth = await requireApiPermission("import.manage");
    if (!auth.ok) return jsonError(auth.status, auth.message);
    const body = await readJson<{ jobId: number; publishValid?: boolean }>(req);
    return jsonOk(commitImportJob(auth.user.id, Number(body.jobId), { publishValid: body.publishValid !== false }));
  } catch (e) {
    return handleError(e);
  }
}
